import { StaffStatus } from './staff';

// 관리자 대시보드(백로그 13번) 기간 프리셋. PRD 4.2절 "7일/30일/직접 선택".
export type DashboardPeriodPreset = '7d' | '30d' | 'custom';

export const DASHBOARD_PERIOD_PRESET_OPTIONS: { value: DashboardPeriodPreset; label: string }[] = [
  { value: '7d', label: '최근 7일' },
  { value: '30d', label: '최근 30일' },
  { value: 'custom', label: '직접 선택' },
];

// "직접 선택" 기간의 최대 길이(일). 너무 긴 기간 요청을 제한한다(PRD 4.2.1).
export const DASHBOARD_MAX_CUSTOM_RANGE_DAYS = 90;

export interface DashboardMetrics {
  reservationCount: number;
  cancelledCount: number;
  cancellationRate: number; // 0~1, reservationCount === 0이면 0
  revenueAmount: number; // 원 단위, 기간 내 결제완료(paid) 합계
  customerCount: number; // 기간 내 방문한 고유 고객 수
  returningCustomerCount: number; // 기간 내 방문 고객 중 재방문 고객(전체 이력 기준) 수
  returningCustomerRate: number; // 0~1, customerCount === 0이면 0
}

// 직원별 담당 예약 현황(PRD 4.3). 매출/정산 금액은 이 화면 자체가 오너 전용이라도 상단 요약
// 카드에서만 다루고 직원별 세부 항목에는 포함하지 않는다(PRD 4.3.1 "매출/정산 상세는 제외").
export interface StaffBreakdownEntry {
  staffId: string | null; // null = 담당자 미배정 예약 묶음
  staffName: string;
  staffStatus: StaffStatus | null;
  reservationCount: number;
  cancelledCount: number;
}
