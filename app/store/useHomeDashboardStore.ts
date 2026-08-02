import { create } from 'zustand';
import { currentWeekRangeKeys, toDateKey, todayDateKey } from '../lib/date';
import { supabase } from '../lib/supabase';
import { ReservationStatus } from '../types/reservation';

type LoadStatus = 'idle' | 'loading' | 'error';

interface RawReservationRow {
  id: string;
  customer_name: string;
  customer_phone: string | null;
  start_at: string;
  status: ReservationStatus;
}

export interface HomeDashboardSummary {
  todayTotal: number;
  todayPending: number;
  todayConfirmed: number;
  todayCancelled: number;
  weekReservationCount: number;
  newCustomersThisWeek: number;
  pendingCount: number;
}

const EMPTY_SUMMARY: HomeDashboardSummary = {
  todayTotal: 0,
  todayPending: 0,
  todayConfirmed: 0,
  todayCancelled: 0,
  weekReservationCount: 0,
  newCustomersThisWeek: 0,
  pendingCount: 0,
};

function buildSummary(rows: RawReservationRow[]): HomeDashboardSummary {
  const today = todayDateKey();
  const [weekStart, weekEnd] = currentWeekRangeKeys(today);

  let todayTotal = 0;
  let todayPending = 0;
  let todayConfirmed = 0;
  let todayCancelled = 0;
  let weekReservationCount = 0;
  let pendingCount = 0;

  // 고객별 첫 방문일(가장 이른 예약)을 찾아 "이번 주 신규 고객"을 판정한다.
  const firstVisitByKey = new Map<string, string>();

  for (const row of rows) {
    const dateKey = toDateKey(new Date(row.start_at));

    if (dateKey === today) {
      todayTotal += 1;
      if (row.status === 'pending') todayPending += 1;
      else if (row.status === 'confirmed') todayConfirmed += 1;
      else if (row.status === 'cancelled') todayCancelled += 1;
    }

    if (row.status !== 'cancelled' && dateKey >= weekStart && dateKey < weekEnd) {
      weekReservationCount += 1;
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

  return {
    todayTotal,
    todayPending,
    todayConfirmed,
    todayCancelled,
    weekReservationCount,
    newCustomersThisWeek,
    pendingCount,
  };
}

interface HomeDashboardState {
  status: LoadStatus;
  errorMessage: string | null;
  summary: HomeDashboardSummary;
  fetchSummary: (shopId: string) => Promise<void>;
}

export const useHomeDashboardStore = create<HomeDashboardState>((set) => ({
  status: 'idle',
  errorMessage: null,
  summary: EMPTY_SUMMARY,

  fetchSummary: async (shopId) => {
    set({ status: 'loading', errorMessage: null });

    try {
      const { data, error } = await supabase
        .from('reservations')
        .select('id,customer_name,customer_phone,start_at,status')
        .eq('shop_id', shopId);

      if (error) throw error;

      set({ status: 'idle', summary: buildSummary(data ?? []), errorMessage: null });
    } catch (err) {
      const message = err instanceof Error ? err.message : '홈 요약 정보를 불러오지 못했습니다.';
      set({ status: 'error', errorMessage: message, summary: EMPTY_SUMMARY });
    }
  },
}));
