import { create } from 'zustand';
import {
  dateKeyToRangeEndExclusiveIso,
  dateKeyToRangeStartIso,
  firstDateKeyOfMonth,
  monthKeyFromDateKey,
  shiftMonthKey,
  todayDateKey,
  toDateKey,
} from '../lib/date';
import { supabase } from '../lib/supabase';
import { Reservation, ReservationStatus } from '../types/reservation';

type LoadStatus = 'idle' | 'loading' | 'error';

// 그리드 dot 계산에는 상태·시각만 필요하다(7-2절 "select 컬럼 최소화" — 성능 설계 핵심).
interface RawMonthReservationRow {
  id: string;
  start_at: string;
  status: ReservationStatus;
}

export interface DayAggregate {
  dateKey: string;
  totalCount: number;
  // start_at 오름차순 앞 3건의 상태(dot 색 결정용). 4건째부터는 담지 않는다.
  dotStatuses: ReservationStatus[];
  overflowCount: number; // totalCount - dotStatuses.length, 0이면 "+N" 미표시
}

function buildAggregates(rows: RawMonthReservationRow[]): Record<string, DayAggregate> {
  const map: Record<string, DayAggregate> = {};

  // rows는 이미 start_at 오름차순으로 조회되므로 그대로 순회하면 dotStatuses도 자동으로 오름차순이 된다.
  for (const row of rows) {
    const dateKey = toDateKey(new Date(row.start_at));
    if (!map[dateKey]) {
      map[dateKey] = { dateKey, totalCount: 0, dotStatuses: [], overflowCount: 0 };
    }
    const agg = map[dateKey];
    agg.totalCount += 1;
    if (agg.dotStatuses.length < 3) agg.dotStatuses.push(row.status);
  }

  Object.values(map).forEach((agg) => {
    agg.overflowCount = Math.max(0, agg.totalCount - agg.dotStatuses.length);
  });

  return map;
}

interface MonthlyCalendarState {
  monthKey: string; // "YYYY-MM"
  status: LoadStatus;
  errorMessage: string | null;
  aggregatesByDate: Record<string, DayAggregate>;
  // 마지막으로 성공적으로 불러온 monthKey. 월별 뷰를 껐다 다시 켜도 같은 달이면 재조회하지 않기
  // 위한 캐시 판별용(설계 문서 9절 "일별 뷰로 돌아가 있는 동안엔 재조회하지 않음").
  loadedMonthKey: string | null;

  // 날짜 탭 → 요약 팝업 상태(5절). 팝업 전용 조회라 일별 뷰의 selectedDate/reservations와는 독립적으로
  // 관리한다 — 팝업만 열어보고 "일별 상세보기"를 누르지 않은 채 닫아도 일별 뷰 상태에 부작용이 없어야 한다.
  popupDateKey: string | null;
  popupStatus: LoadStatus;
  popupErrorMessage: string | null;
  popupReservations: Reservation[];

  // 월별 뷰에 처음 진입(또는 이미 불러온 달로 복귀)했을 때 호출 — 같은 monthKey면 재조회 스킵.
  ensureMonthLoaded: (shopId: string) => void;
  // 이전/다음 달 이동 — 매번 새로 조회한다(캐싱 범위 밖, 설계 문서 9절).
  goToMonth: (shopId: string, deltaMonths: number) => void;
  openPopup: (shopId: string, dateKey: string) => void;
  closePopup: () => void;
}

export const useMonthlyCalendarStore = create<MonthlyCalendarState>((set, get) => {
  const fetchMonthSummary = async (shopId: string, monthKey: string) => {
    set({ status: 'loading', errorMessage: null });

    try {
      const rangeStart = dateKeyToRangeStartIso(firstDateKeyOfMonth(monthKey));
      const rangeEnd = dateKeyToRangeStartIso(firstDateKeyOfMonth(shiftMonthKey(monthKey, 1)));

      const { data, error } = await supabase
        .from('reservations')
        .select('id,start_at,status')
        .eq('shop_id', shopId)
        .gte('start_at', rangeStart)
        .lt('start_at', rangeEnd)
        .order('start_at', { ascending: true });

      if (error) throw error;

      // goToMonth를 연속으로 여러 번 눌러 여러 요청이 동시에 떠 있을 수 있다. 응답이 늦게 온 요청이
      // 이미 다른 달로 이동한 최신 상태를 덮어쓰지 않도록, 현재 monthKey와 이 요청이 요청했던
      // monthKey가 같을 때만 반영한다(openPopup의 popupDateKey 최신성 검사와 동일한 원칙).
      if (get().monthKey !== monthKey) return;

      set({
        status: 'idle',
        errorMessage: null,
        aggregatesByDate: buildAggregates(data ?? []),
        loadedMonthKey: monthKey,
      });
    } catch (err) {
      if (get().monthKey !== monthKey) return;
      const message = err instanceof Error ? err.message : '월별 예약 요약을 불러오지 못했습니다.';
      set({ status: 'error', errorMessage: message });
    }
  };

  return {
    monthKey: monthKeyFromDateKey(todayDateKey()),
    status: 'idle',
    errorMessage: null,
    aggregatesByDate: {},
    loadedMonthKey: null,

    popupDateKey: null,
    popupStatus: 'idle',
    popupErrorMessage: null,
    popupReservations: [],

    ensureMonthLoaded: (shopId) => {
      const { monthKey, loadedMonthKey } = get();
      if (loadedMonthKey === monthKey) return;
      fetchMonthSummary(shopId, monthKey);
    },

    goToMonth: (shopId, deltaMonths) => {
      const newMonthKey = shiftMonthKey(get().monthKey, deltaMonths);
      set({ monthKey: newMonthKey });
      fetchMonthSummary(shopId, newMonthKey);
    },

    openPopup: async (shopId, dateKey) => {
      set({ popupDateKey: dateKey, popupStatus: 'loading', popupErrorMessage: null, popupReservations: [] });

      try {
        const rangeStart = dateKeyToRangeStartIso(dateKey);
        const rangeEnd = dateKeyToRangeEndExclusiveIso(dateKey);

        const { data, error } = await supabase
          .from('reservations')
          .select('*')
          .eq('shop_id', shopId)
          .gte('start_at', rangeStart)
          .lt('start_at', rangeEnd)
          .order('start_at', { ascending: true });

        if (error) throw error;

        // 팝업이 열려 있는 동안 사용자가 이미 다른 날짜를 다시 탭했을 수 있어, 응답이 최신 요청의
        // 것인지 확인 후에만 반영한다(느린 응답이 최신 팝업 내용을 덮어쓰는 경쟁 상태 방지).
        if (get().popupDateKey !== dateKey) return;

        set({ popupStatus: 'idle', popupErrorMessage: null, popupReservations: data ?? [] });
      } catch (err) {
        if (get().popupDateKey !== dateKey) return;
        const message = err instanceof Error ? err.message : '예약 목록을 불러오지 못했습니다.';
        set({ popupStatus: 'error', popupErrorMessage: message });
      }
    },

    closePopup: () => set({ popupDateKey: null, popupStatus: 'idle', popupErrorMessage: null, popupReservations: [] }),
  };
});
