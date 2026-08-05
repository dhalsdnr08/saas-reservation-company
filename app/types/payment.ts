export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'cancelled' | 'refund_requested' | 'refunded';

export const PAYMENT_STATUS_LABEL: Record<PaymentStatus, string> = {
  pending: '결제 대기',
  paid: '결제 완료',
  failed: '결제 실패',
  cancelled: '결제 취소',
  refund_requested: '환불 요청됨',
  refunded: '환불 완료',
};

// create_payment_intent RPC 응답 (금액은 서버가 services.price에서 계산 — 클라이언트가 보낸 값이 아니다).
export interface PaymentIntent {
  payment_id: string;
  pg_order_id: string;
  amount: number;
  currency: string;
  shop_name: string;
}

// get_payment_status RPC 응답 (폴링용 — 클라이언트 콜백이 아니라 서버가 확정한 상태만 신뢰한다).
export interface PaymentStatusResult {
  status: PaymentStatus;
  amount: number;
  currency: string;
  shop_name: string;
  failed_reason: string | null;
  paid_at: string | null;
}

// 오너 결제 내역 화면(payments 테이블 + reservations 임베드 조회) 표시용.
export interface PaymentHistoryEntry {
  id: string;
  shop_id: string;
  reservation_id: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  failed_reason: string | null;
  paid_at: string | null;
  refund_requested_at: string | null;
  refunded_at: string | null;
  created_at: string;
  reservations: {
    customer_name: string;
    service_name: string;
    start_at: string;
  } | null;
}
