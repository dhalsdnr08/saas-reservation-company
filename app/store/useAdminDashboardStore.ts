import { create } from 'zustand';
import {
  dateKeyRangeLengthDays,
  dateKeyToRangeEndExclusiveIso,
  dateKeyToRangeStartIso,
  isValidDateKey,
  presetRangeKeys,
  todayDateKey,
} from '../lib/date';
import { supabase } from '../lib/supabase';
import { RETURNING_VISIT_THRESHOLD } from '../types/customer';
import {
  DASHBOARD_MAX_CUSTOM_RANGE_DAYS,
  DashboardMetrics,
  DashboardPeriodPreset,
  StaffBreakdownEntry,
} from '../types/dashboard';
import { ReservationStatus } from '../types/reservation';
import { Staff } from '../types/staff';

type LoadStatus = 'idle' | 'loading' | 'error';

interface RawReservationRow {
  id: string;
  staff_id: string | null;
  customer_name: string;
  customer_phone: string | null;
  status: ReservationStatus;
  start_at: string;
}

interface RawPaymentRow {
  amount: number;
  status: string;
  paid_at: string | null;
}

const EMPTY_METRICS: DashboardMetrics = {
  reservationCount: 0,
  cancelledCount: 0,
  cancellationRate: 0,
  revenueAmount: 0,
  customerCount: 0,
  returningCustomerCount: 0,
  returningCustomerRate: 0,
};

function customerKeyOf(row: { customer_name: string; customer_phone: string | null }): string {
  return row.customer_phone ? `phone:${row.customer_phone}` : `name:${row.customer_name}`;
}

function computeMetricsAndBreakdown(
  allReservations: RawReservationRow[],
  allPayments: RawPaymentRow[],
  staffList: Staff[],
  startDateKey: string,
  endDateKey: string
): { metrics: DashboardMetrics; staffBreakdown: StaffBreakdownEntry[] } {
  const periodStartIso = dateKeyToRangeStartIso(startDateKey);
  const periodEndExclusiveIso = dateKeyToRangeEndExclusiveIso(endDateKey);

  // 재방문 판정은 CRM(백로그 9번, useCustomerManagementStore)과 동일하게 "취소 제외 전체 이력
  // 방문 2회 이상"을 기준으로 삼는다. 선택된 기간과 무관하게 전체 예약 이력을 기준으로 계산해야
  // 하므로(예: 지난달 재방문한 고객이 이번 주에 또 왔다면 "재방문"이어야 함) 전체 목록을 순회한다.
  const completedCountByKey = new Map<string, number>();
  for (const row of allReservations) {
    if (row.status === 'cancelled') continue;
    const key = customerKeyOf(row);
    completedCountByKey.set(key, (completedCountByKey.get(key) ?? 0) + 1);
  }

  const periodReservations = allReservations.filter(
    (row) => row.start_at >= periodStartIso && row.start_at < periodEndExclusiveIso
  );

  const reservationCount = periodReservations.length;
  const cancelledCount = periodReservations.filter((row) => row.status === 'cancelled').length;
  const cancellationRate = reservationCount > 0 ? cancelledCount / reservationCount : 0;

  const periodCustomerKeys = new Set(periodReservations.map(customerKeyOf));
  let returningCustomerCount = 0;
  for (const key of periodCustomerKeys) {
    if ((completedCountByKey.get(key) ?? 0) >= RETURNING_VISIT_THRESHOLD) returningCustomerCount += 1;
  }
  const customerCount = periodCustomerKeys.size;
  const returningCustomerRate = customerCount > 0 ? returningCustomerCount / customerCount : 0;

  const revenueAmount = allPayments
    .filter(
      (payment) =>
        payment.status === 'paid' &&
        payment.paid_at !== null &&
        payment.paid_at >= periodStartIso &&
        payment.paid_at < periodEndExclusiveIso
    )
    .reduce((sum, payment) => sum + payment.amount, 0);

  const metrics: DashboardMetrics = {
    reservationCount,
    cancelledCount,
    cancellationRate,
    revenueAmount,
    customerCount,
    returningCustomerCount,
    returningCustomerRate,
  };

  // 직원별 담당 예약 현황(PRD 4.3.1): 매출/정산 상세(결제 금액 등)는 포함하지 않는다 — 화면
  // 전체가 오너 전용이라도 금액은 상단 요약 카드에서만 다룬다.
  const byStaffId = new Map<string, { reservationCount: number; cancelledCount: number }>();
  let unassignedReservationCount = 0;
  let unassignedCancelledCount = 0;
  for (const row of periodReservations) {
    if (!row.staff_id) {
      unassignedReservationCount += 1;
      if (row.status === 'cancelled') unassignedCancelledCount += 1;
      continue;
    }
    const entry = byStaffId.get(row.staff_id) ?? { reservationCount: 0, cancelledCount: 0 };
    entry.reservationCount += 1;
    if (row.status === 'cancelled') entry.cancelledCount += 1;
    byStaffId.set(row.staff_id, entry);
  }

  // 직원이 이번 기간에 담당 예약이 0건이거나 이미 해제(revoked)됐어도 목록에 그대로 노출한다
  // (PRD 4.3.1 "직원이 비활성/삭제된 경우에도 과거 데이터 표시는 정책에 따라 처리").
  const staffBreakdown: StaffBreakdownEntry[] = staffList.map((staff) => {
    const entry = byStaffId.get(staff.id) ?? { reservationCount: 0, cancelledCount: 0 };
    return {
      staffId: staff.id,
      staffName: staff.name,
      staffStatus: staff.status,
      reservationCount: entry.reservationCount,
      cancelledCount: entry.cancelledCount,
    };
  });

  if (unassignedReservationCount > 0) {
    staffBreakdown.push({
      staffId: null,
      staffName: '담당자 미배정',
      staffStatus: null,
      reservationCount: unassignedReservationCount,
      cancelledCount: unassignedCancelledCount,
    });
  }

  staffBreakdown.sort((a, b) => b.reservationCount - a.reservationCount);

  return { metrics, staffBreakdown };
}

const initial7d = presetRangeKeys(7);

interface AdminDashboardState {
  periodPreset: DashboardPeriodPreset;
  startDateKey: string;
  endDateKey: string;
  customStartInput: string;
  customEndInput: string;
  customRangeError: string | null;

  status: LoadStatus;
  errorMessage: string | null;
  metrics: DashboardMetrics;
  staffBreakdown: StaffBreakdownEntry[];

  // 서버에서 받아온 원본(가공 전) 데이터. 기간을 바꿀 때마다 다시 조회하지 않고 이 값을 그대로
  // 재집계한다(HomeDashboardScreen과 동일한 "클라이언트 집계" 판단 — 예약량이 늘면 RPC/집계 뷰로
  // 전환 필요, useHomeDashboardStore.ts 주석 참고).
  _allReservations: RawReservationRow[];
  _allPayments: RawPaymentRow[];
  _staffList: Staff[];

  fetchDashboard: (shopId: string) => Promise<void>;
  setPeriodPreset: (preset: DashboardPeriodPreset) => void;
  setCustomStartInput: (value: string) => void;
  setCustomEndInput: (value: string) => void;
  applyCustomRange: () => void;
}

export const useAdminDashboardStore = create<AdminDashboardState>((set, get) => ({
  periodPreset: '7d',
  startDateKey: initial7d[0],
  endDateKey: initial7d[1],
  customStartInput: initial7d[0],
  customEndInput: initial7d[1],
  customRangeError: null,

  status: 'idle',
  errorMessage: null,
  metrics: EMPTY_METRICS,
  staffBreakdown: [],

  _allReservations: [],
  _allPayments: [],
  _staffList: [],

  fetchDashboard: async (shopId) => {
    set({ status: 'loading', errorMessage: null });

    try {
      // payments/staff 테이블 조회는 아래 이유로 화면 전체가 오너 전용이라도 이중으로 안전하다:
      // payments는 RLS가 오너 select만 허용(0011), staff는 오너 전체 조회 정책(staff_owner_select,
      // 0005)만 매칭되므로 직원 role 세션이 URL 조작으로 여기 도달해도 데이터는 비어 있다.
      const [reservationsResult, paymentsResult, staffResult] = await Promise.all([
        supabase
          .from('reservations')
          .select('id,staff_id,customer_name,customer_phone,status,start_at')
          .eq('shop_id', shopId),
        supabase.from('payments').select('amount,status,paid_at').eq('shop_id', shopId),
        supabase.from('staff').select('id,shop_id,name,phone,status,invite_code,invited_at,accepted_at').eq('shop_id', shopId),
      ]);

      if (reservationsResult.error) throw reservationsResult.error;
      if (paymentsResult.error) throw paymentsResult.error;
      if (staffResult.error) throw staffResult.error;

      set({
        status: 'idle',
        errorMessage: null,
        _allReservations: reservationsResult.data ?? [],
        _allPayments: paymentsResult.data ?? [],
        _staffList: staffResult.data ?? [],
      });

      const { startDateKey, endDateKey } = get();
      const { metrics, staffBreakdown } = computeMetricsAndBreakdown(
        get()._allReservations,
        get()._allPayments,
        get()._staffList,
        startDateKey,
        endDateKey
      );
      set({ metrics, staffBreakdown });
    } catch (err) {
      const message = err instanceof Error ? err.message : '대시보드 데이터를 불러오지 못했습니다.';
      set({ status: 'error', errorMessage: message, metrics: EMPTY_METRICS, staffBreakdown: [] });
    }
  },

  setPeriodPreset: (preset) => {
    if (preset === 'custom') {
      // "직접 선택"으로 전환 시 입력칸은 직전 유효 범위를 그대로 시작값으로 보여준다.
      set((state) => ({
        periodPreset: preset,
        customStartInput: state.startDateKey,
        customEndInput: state.endDateKey,
        customRangeError: null,
      }));
      return;
    }

    const days = preset === '7d' ? 7 : 30;
    const [startDateKey, endDateKey] = presetRangeKeys(days, todayDateKey());
    const { metrics, staffBreakdown } = computeMetricsAndBreakdown(
      get()._allReservations,
      get()._allPayments,
      get()._staffList,
      startDateKey,
      endDateKey
    );
    set({ periodPreset: preset, startDateKey, endDateKey, customRangeError: null, metrics, staffBreakdown });
  },

  setCustomStartInput: (value) => set({ customStartInput: value }),
  setCustomEndInput: (value) => set({ customEndInput: value }),

  // 기간 유효성 검증(PRD 4.2.1): 형식이 올바른 날짜여야 하고, 시작일<=종료일이어야 하며,
  // 너무 긴 기간 요청은 제한한다(DASHBOARD_MAX_CUSTOM_RANGE_DAYS). 검증 실패 시 지표는
  // 갱신하지 않고 에러 메시지만 보여준다.
  applyCustomRange: () => {
    const { customStartInput, customEndInput } = get();

    if (!isValidDateKey(customStartInput) || !isValidDateKey(customEndInput)) {
      set({ customRangeError: '날짜 형식이 올바르지 않습니다 (예: 2026-08-01).' });
      return;
    }

    if (customStartInput > customEndInput) {
      set({ customRangeError: '시작일은 종료일보다 늦을 수 없습니다.' });
      return;
    }

    const rangeDays = dateKeyRangeLengthDays(customStartInput, customEndInput);
    if (rangeDays > DASHBOARD_MAX_CUSTOM_RANGE_DAYS) {
      set({
        customRangeError: `기간은 최대 ${DASHBOARD_MAX_CUSTOM_RANGE_DAYS}일까지 선택할 수 있습니다. 더 긴 기간은 최근 30일 프리셋을 여러 번 나눠 확인해주세요.`,
      });
      return;
    }

    const { metrics, staffBreakdown } = computeMetricsAndBreakdown(
      get()._allReservations,
      get()._allPayments,
      get()._staffList,
      customStartInput,
      customEndInput
    );
    set({
      startDateKey: customStartInput,
      endDateKey: customEndInput,
      customRangeError: null,
      metrics,
      staffBreakdown,
    });
  },
}));
