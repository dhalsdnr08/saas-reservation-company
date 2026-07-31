import { ReservationStatus } from './reservation';

// 재방문 판정 기준: 취소되지 않은 예약이 2건 이상이면 재방문 고객으로 간주한다.
export const RETURNING_VISIT_THRESHOLD = 2;

export interface CustomerVisit {
  reservationId: string;
  serviceName: string;
  startAt: string;
  status: ReservationStatus;
}

// 고객 식별 키: 전화번호가 있으면 전화번호, 없으면 이름 기준으로 묶는다(한계: 동명이인·번호 미입력 고객은
// 서로 다른 방문이 하나로 합쳐지거나 갈라질 수 있음 — supabase/README.md에 기록).
export interface CustomerSummary {
  key: string;
  name: string;
  phone: string | null;
  visitCount: number;
  completedVisitCount: number;
  lastVisitAt: string;
  lastServiceName: string;
  isReturning: boolean;
  visits: CustomerVisit[];
}
