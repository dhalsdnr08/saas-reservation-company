import { create } from 'zustand';
import { combineDateAndTime, shiftDateKey, startOfWeekDateKey, todayDateKey } from '../lib/date';
import { supabase } from '../lib/supabase';
import { ReservationStatus } from '../types/reservation';

type Status = 'idle' | 'loading' | 'error';

interface RawRow {
  customer_name: string;
  customer_phone: string | null;
  start_at: string;
  status: ReservationStatus;
}

export interface HomeDashboardSummary {
  todayTotal: number;
  todayByStatus: Record<ReservationStatus, number>;
  weekReservationCount: number;
  weekPendingCount: number;
  weekNewCustomerCount: number;
}

const EMPTY_SUMMARY: HomeDashboardSummary = {
  todayTotal: 0,
  todayByStatus: { pending: 0, confirmed: 0, cancelled: 0 },
  weekReservationCount: 0,
  weekPendingCount: 0,
  weekNewCustomerCount: 0,
};

interface HomeDashboardState {
  status: Status;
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
      const today = todayDateKey();
      const weekStart = startOfWeekDateKey(today);
      const weekEnd = shiftDateKey(weekStart, 7);
      const todayRangeStart = combineDateAndTime(today, '00:00').toISOString();
      const todayRangeEnd = combineDateAndTime(shiftDateKey(today, 1), '00:00').toISOString();
      const weekRangeStart = combineDateAndTime(weekStart, '00:00').toISOString();
      const weekRangeEnd = combineDateAndTime(weekEnd, '00:00').toISOString();

      // "이번 주 신규 고객"(첫 방문이 이번 주인 고객) 판정에는 이번 주 이전 방문 이력까지 필요해서
      // 이번 주 끝까지의 예약 전체를 가져와 클라이언트에서 계산한다(CustomerManagementScreen과 동일한 패턴 —
      // 예약 건수가 많아지면 RPC 집계로 옮길 것을 outbox/design-ia-navigation-2026-07-31.md 8-2절이 권고함).
      const { data, error } = await supabase
        .from('reservations')
        .select('customer_name,customer_phone,start_at,status')
        .eq('shop_id', shopId)
        .lt('start_at', weekRangeEnd)
        .order('start_at', { ascending: true });

      if (error) throw error;

      const rows = (data ?? []) as RawRow[];
      const todayByStatus: Record<ReservationStatus, number> = { pending: 0, confirmed: 0, cancelled: 0 };
      let todayTotal = 0;
      let weekReservationCount = 0;
      let weekPendingCount = 0;
      const firstVisitAt = new Map<string, string>();

      for (const row of rows) {
        const key = row.customer_phone ? `phone:${row.customer_phone}` : `name:${row.customer_name}`;
        const existing = firstVisitAt.get(key);
        if (!existing || row.start_at < existing) {
          firstVisitAt.set(key, row.start_at);
        }

        if (row.start_at >= todayRangeStart && row.start_at < todayRangeEnd) {
          todayTotal += 1;
          todayByStatus[row.status] += 1;
        }
        if (row.start_at >= weekRangeStart && row.start_at < weekRangeEnd) {
          weekReservationCount += 1;
          if (row.status === 'pending') weekPendingCount += 1;
        }
      }

      let weekNewCustomerCount = 0;
      for (const firstAt of firstVisitAt.values()) {
        if (firstAt >= weekRangeStart && firstAt < weekRangeEnd) weekNewCustomerCount += 1;
      }

      set({
        status: 'idle',
        errorMessage: null,
        summary: { todayTotal, todayByStatus, weekReservationCount, weekPendingCount, weekNewCustomerCount },
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : '홈 요약 정보를 불러오지 못했습니다.';
      set({ status: 'error', errorMessage: message });
    }
  },
}));
