// 포트원(PortOne) V2 웹훅 payload({ type, timestamp, data }) → 이 프로젝트의
// `process_payment_webhook` RPC 파라미터로의 매핑. 서명 검증(verifySignature.ts)과 마찬가지로
// Deno 전용 API 없이 순수 함수로 분리해 index.ts(Deno.serve/Supabase 클라이언트) 없이도
// Node/tsx로 격리 테스트할 수 있게 했다.
//
// payload 구조 근거(2026-08-11, 공식 리포지토리 generated 타입 직접 열람):
//   https://github.com/portone-io/server-sdk/tree/main/javascript/src/generated/webhook
// 이 프로젝트는 단발 카드결제만 쓰고(app/lib/portone.ts, 빌링키/정기결제 미사용) 4가지 상태만
// 추적하므로(0011_payments.sql payments.status check 제약: paid/failed/cancelled/refund_requested/
// refunded, process_payment_webhook이 받는 건 이 중 paid/failed/cancelled/refunded 4개) 그 외
// 이벤트 타입(Ready/PayPending/Confirm/VirtualAccountIssued/DisputeCreated/DisputeResolved/
// CancelPending/BillingKey.*)은 매핑하지 않는다 — index.ts가 이 함수가 null을 반환하면 200으로만
// ack하고(포트원이 재시도하지 않도록) RPC를 호출하지 않는다.

export interface PortOneWebhookPayload {
  type: string;
  timestamp?: string;
  data?: {
    paymentId?: string;
    transactionId?: string;
    storeId?: string;
    cancellationId?: string;
  };
}

export type PaymentStatus = 'paid' | 'failed' | 'refunded';

export interface MappedWebhookEvent {
  status: PaymentStatus;
  paymentId: string;
  transactionId: string | null;
}

// Transaction.Cancelled/PartialCancelled 모두 'refunded'로 매핑한다 — 결제 완료 후 취소는 이 도메인에서
// "환불"과 동의어다(카드 매출 취소 = 고객에게 돈이 돌아감). PartialCancelled(부분 취소)도 이 스키마엔
// 부분 금액을 추적하는 컬럼이 없어(payments.refund_amount는 있지만 이 웹훅 경로에서 채우지 않음) 동일하게
// 취급한다 — 부분환불 금액을 정확히 반영하려면 별도 컬럼/로직이 필요하다(알려진 단순화,
// supabase/README.md에 기록).
const EVENT_TYPE_TO_STATUS: Partial<Record<string, PaymentStatus>> = {
  'Transaction.Paid': 'paid',
  'Transaction.Failed': 'failed',
  'Transaction.Cancelled': 'refunded',
  'Transaction.PartialCancelled': 'refunded',
};

// payload가 이 프로젝트가 추적하는 이벤트가 아니거나 필수 필드(data.paymentId)가 없으면 null을
// 반환한다. null은 "이 이벤트는 무시하고 200으로 ack만 한다"는 뜻이지 오류가 아니다.
export function mapPortOneWebhookEvent(payload: PortOneWebhookPayload): MappedWebhookEvent | null {
  const status = EVENT_TYPE_TO_STATUS[payload.type];
  if (!status) return null;

  const paymentId = payload.data?.paymentId;
  if (!paymentId) return null;

  return {
    status,
    paymentId,
    transactionId: payload.data?.transactionId ?? null,
  };
}
