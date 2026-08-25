import { create } from 'zustand';
import { currentWeekRangeKeys, toDateKey, todayDateKey } from '../lib/date';
import { supabase } from '../lib/supabase';
import { Reservation, ReservationStatus } from '../types/reservation';
import { Staff } from '../types/staff';

type LoadStatus = 'idle' | 'loading' | 'error';

// 2026-08-26 — 홈 화면 "오늘 타임라인"(TimelineReservationList 재사용)이 memo 등 전체 컬럼을
// 요구해 select를 '*'로 넓혔다(예전엔 다음 예약 3건 요약에 필요한 컬럼만 좁게 조회했음).
type RawReservationRow = Reservation;

// 홈 화면 "다음 예약" 행 1건 (백로그 14-5, outbox/design-home-density-2026-08-08.md 2절).
export interface UpcomingReservation {
  id: string;
  customerName: string;
  serviceName: string;
  startAt: string;
  endAt: string;
  status: ReservationStatus;
  staffId: string | null;
}

export interface HomeDashboardSummary {
  todayTotal: number;
  todayPending: number;
  todayConfirmed: number;
  todayCancelled: number;
  weekReservationCount: number;
  // 이번 주 요일별(월~일, 7칸) 예약 건수 — "이번 주 요약 카드"의 막대 그래프용
  // (outbox/design-home-density-2026-08-08.md 3절, weekReservationCount와 동일한 취소 제외 필터).
  weekDailyCounts: number[];
  // 오늘 요일 인덱스(0=월 ... 6=일) — 막대 그래프에서 오늘 막대만 강조하기 위함.
  todayWeekdayIndex: number;
  newCustomersThisWeek: number;
  pendingCount: number;
  // 오늘 남은 예약(취소 제외, 시작 시각 오름차순) 중 상위 3건. "다음 예약 N분 후" 배너에서 씀.
  upcomingReservations: UpcomingReservation[];
  // 2026-08-26 신규 — 홈 화면 세로 타임라인(L-01c)용. 지난 것/앞으로 것 구분 없이 오늘 전체를
  // 시작 시각 오름차순으로 담는다(TimelineReservationList가 그대로 받는 Reservation[] 형태).
  todayReservations: Reservation[];
}

const EMPTY_SUMMARY: HomeDashboardSummary = {
  todayTotal: 0,
  todayPending: 0,
  todayConfirmed: 0,
  todayCancelled: 0,
  weekReservationCount: 0,
  weekDailyCounts: [0, 0, 0, 0, 0, 0, 0],
  todayWeekdayIndex: 0,
  newCustomersThisWeek: 0,
  pendingCount: 0,
  upcomingReservations: [],
  todayReservations: [],
};

const UPCOMING_RESERVATIONS_LIMIT = 3;

function buildSummary(rows: RawReservationRow[]): HomeDashboardSummary {
  const today = todayDateKey();
  const [weekStart, weekEnd] = currentWeekRangeKeys(today);
  const now = new Date();

  let todayTotal = 0;
  let todayPending = 0;
  let todayConfirmed = 0;
  let todayCancelled = 0;
  let weekReservationCount = 0;
  let pendingCount = 0;
  const weekDailyCounts = [0, 0, 0, 0, 0, 0, 0]; // 월=0 ... 일=6

  // 고객별 첫 방문일(가장 이른 예약)을 찾아 "이번 주 신규 고객"을 판정한다.
  const firstVisitByKey = new Map<string, string>();
  const upcomingCandidates: RawReservationRow[] = [];
  const todayRows: RawReservationRow[] = [];

  for (const row of rows) {
    const startDate = new Date(row.start_at);
    const dateKey = toDateKey(startDate);

    if (dateKey === today) {
      todayTotal += 1;
      if (row.status === 'pending') todayPending += 1;
      else if (row.status === 'confirmed') todayConfirmed += 1;
      else if (row.status === 'cancelled') todayCancelled += 1;

      todayRows.push(row);

      if (row.status !== 'cancelled' && startDate >= now) {
        upcomingCandidates.push(row);
      }
    }

    if (row.status !== 'cancelled' && dateKey >= weekStart && dateKey < weekEnd) {
      weekReservationCount += 1;
      const isoWeekday = (startDate.getDay() + 6) % 7; // 월=0 ... 일=6
      weekDailyCounts[isoWeekday] += 1;
    }

    if (row.status === 'pending') pendingCount += 1;

    const key = row.customer_phone ? `phone:${row.customer_phone}` : `name:${row.customer_name}`;
    const existing = firstVisitByKey.get(key);
    if (!existing || row.start_at < existing) {
      firstVisitByKey.set(key, row.start_at);
    }
  }

  let newCustomersThisWeek = 0;
  for (const firstVisitAt of firstVisitByKey.values()) {
    const dateKey = toDateKey(new Date(firstVisitAt));
    if (dateKey >= weekStart && dateKey < weekEnd) newCustomersThisWeek += 1;
  }

  upcomingCandidates.sort((a, b) => a.start_at.localeCompare(b.start_at));
  const upcomingReservations: UpcomingReservation[] = upcomingCandidates
    .slice(0, UPCOMING_RESERVATIONS_LIMIT)
    .map((row) => ({
      id: row.id,
      customerName: row.customer_name,
      serviceName: row.service_name,
      startAt: row.start_at,
      endAt: row.end_at,
      status: row.status,
      staffId: row.staff_id,
    }));

  const [ty, tm, td] = today.split('-').map(Number);
  const todayWeekdayIndex = (new Date(ty, tm - 1, td).getDay() + 6) % 7;

  todayRows.sort((a, b) => a.start_at.localeCompare(b.start_at));

  return {
    todayTotal,
    todayPending,
    todayConfirmed,
    todayCancelled,
    weekReservationCount,
    weekDailyCounts,
    todayWeekdayIndex,
    newCustomersThisWeek,
    pendingCount,
    upcomingReservations,
    todayReservations: todayRows,
  };
}

interface HomeDashboardState {
  status: LoadStatus;
  errorMessage: string | null;
  summary: HomeDashboardSummary;
  // "다음 예약" 행의 담당자 아바타 표시용 — useReservationCalendarStore와 동일한 패턴으로 이
  // 화면에서 별도로 fetch한다(설계 문서 4절, 스토어 간 상태 공유는 범위 밖).
  staffOptions: Staff[];
  allStaffNameById: Record<string, string>;
  fetchSummary: (shopId: string) => Promise<void>;
  fetchStaffOptions: (shopId: string) => Promise<void>;
}

export const useHomeDashboardStore = create<HomeDashboardState>((set) => ({
  status: 'idle',
  errorMessage: null,
  summary: EMPTY_SUMMARY,
  staffOptions: [],
  allStaffNameById: {},

  fetchSummary: async (shopId) => {
    set({ status: 'loading', errorMessage: null });

    try {
      const { data, error } = await supabase.from('reservations').select('*').eq('shop_id', shopId);

      if (error) throw error;

      set({ status: 'idle', summary: buildSummary(data ?? []), errorMessage: null });
    } catch (err) {
      const message = err instanceof Error ? err.message : '홈 요약 정보를 불러오지 못했습니다.';
      set({ status: 'error', errorMessage: message, summary: EMPTY_SUMMARY });
    }
  },

  fetchStaffOptions: async (shopId) => {
    const { data, error } = await supabase
      .from('staff')
      .select('id,shop_id,name,phone,status,invite_code,invited_at,accepted_at')
      .eq('shop_id', shopId)
      .order('accepted_at', { ascending: true });

    if (!error) {
      const all = data ?? [];
      set({
        staffOptions: all.filter((member) => member.status === 'active'),
        allStaffNameById: Object.fromEntries(all.map((member) => [member.id, member.name])),
      });
    }
  },
}));
