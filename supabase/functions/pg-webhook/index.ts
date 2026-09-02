// PG 결제 웹훅 수신 Edge Function (백로그 12번, docs/prd/10-13-remaining-features.md 3.2절).
//
// 2026-08-11 재작성: 포트원(PortOne) V2 실제 웹훅 스킴으로 교체(오민욱님 지시, 배경은
// docs/status/dev.md 2026-08-11 기록 참고). 그동안 자리표시자였던 `X-PG-Signature` 단일 헤더 +
// HMAC-hex 방식을 걷어내고, 포트원이 실제로 보내는 Svix 호환 방식(`webhook-id`/`webhook-timestamp`/
// `webhook-signature` 3개 헤더, HMAC-SHA256 base64 `v1,<sig>`, ±5분 톨러런스)으로 교체했다.
// 서명 검증 알고리즘 자체와 그 근거는 `verifySignature.ts` 상단 주석 참고, 이벤트 타입→상태 매핑은
// `mapWebhookEvent.ts` 참고 — 둘 다 Deno 전용 API 없이 순수 함수라 Node/tsx로 격리 테스트했다.
//
// 이 함수만이 supabase/migrations/0011_payments.sql의 process_payment_webhook()을 호출할 수 있다
// (그 함수는 anon/authenticated에 grant execute를 주지 않았고, 이 함수는 SUPABASE_SERVICE_ROLE_KEY로
// 클라이언트를 만들어 서버 권한으로만 호출한다). 즉 "결제 성공"을 만들어낼 수 있는 유일한 경로가
// 이 파일이며, 그마저도 아래 서명 검증을 통과해야 한다 — 클라이언트(앱)는 이 경로에 접근할 방법이 없다.
//
// 배포/설정(사람이 해야 함 — 이 개발 샌드박스에는 서비스 롤 키/Supabase CLI 배포 권한이 없어
// 실제 배포·엔드투엔드 검증은 못 했다. 체크리스트는 supabase/README.md 0011_payments.sql/
// pg-webhook 절에도 정리해뒀다):
//   1. 포트원 관리자콘솔 > 웹훅에서 웹훅 시크릿 키를 발급받는다(`whsec_`로 시작하는 값).
//   2. `supabase secrets set PG_WEBHOOK_SECRET=<위에서 발급받은 시크릿>`
//   3. `supabase functions deploy pg-webhook`
//   4. 포트원 관리자콘솔 > 웹훅 설정에 이 함수의 URL을 등록한다:
//      `https://<project-ref>.supabase.co/functions/v1/pg-webhook`
//   5. 포트원 콘솔의 "웹훅 테스트 발송" 기능으로 실제 이벤트를 한 번 보내 200 응답과
//      `payments`/`reservations` 테이블 반영을 직접 확인할 것(이 개발 샌드박스는 여기까지 검증 불가).

import { createClient } from 'jsr:@supabase/supabase-js@2';
import { mapPortOneWebhookEvent, PortOneWebhookPayload } from './mapWebhookEvent.ts';
import { verifyPortOneWebhookSignature } from './verifySignature.ts';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const WEBHOOK_SECRET = Deno.env.get('PG_WEBHOOK_SECRET');

// 콜드스타트 시점에 바로 경고를 남긴다 — 이전엔 요청이 실제로 들어와야만
// verifySignature.ts의 MISSING_SECRET 사유가 요청별 로그에 찍혔는데, 그 로그를 보지 않으면
// 클라이언트(포트원)에는 어차피 항상 동일한 401 INVALID_SIGNATURE만 보여(아래 verifyResult.ok
// 분기 주석 참고, 사유를 응답 본문에 노출하지 않는 건 의도된 보안 설계) 원인이 시크릿 미등록인지
// 진짜 서명 불일치인지 밖에서 구분이 안 됐다. 배포 직후 함수 로그를 한 번만 봐도 바로 원인이
// 드러나도록 부팅 시점에 한 번 명시적으로 경고한다(2026-08-25, dhalsdnr08님 요청으로 확인 중
// 발견 — 401 원인 진단 과정 정리는 docs/status/dev.md 2026-08-25 기록 참고).
if (!WEBHOOK_SECRET) {
  console.error(
    '[pg-webhook] PG_WEBHOOK_SECRET이 설정되지 않았습니다 — 모든 웹훅이 401(INVALID_SIGNATURE)로 거부됩니다. ' +
      '`supabase secrets set PG_WEBHOOK_SECRET=<포트원 콘솔 V2 탭에서 발급받은 whsec_... 값>`으로 등록하세요.'
  );
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  // 서명은 raw body 문자열 그대로에 대해 계산되므로, JSON.parse보다 먼저 원문을 확보해야 한다
  // (파싱 후 재직렬화하면 키 순서/공백 차이로 서명이 달라질 수 있다).
  const rawBody = await req.text();

  const verifyResult = await verifyPortOneWebhookSignature(WEBHOOK_SECRET, rawBody, {
    webhookId: req.headers.get('webhook-id'),
    webhookTimestamp: req.headers.get('webhook-timestamp'),
    webhookSignature: req.headers.get('webhook-signature'),
  });

  if (!verifyResult.ok) {
    // 서명 검증 실패는 공격자가 결제 성공을 위조하려는 시도일 수 있으므로 상세 사유를 응답 본문에
    // 노출하지 않는다 — 사유는 서버 로그(Edge Function 로그)에만 남긴다.
    console.error('pg-webhook signature verification failed:', verifyResult.reason);
    return new Response(JSON.stringify({ error: 'INVALID_SIGNATURE' }), {
      status: 401,
      headers: { 'content-type': 'application/json' },
    });
  }

  let payload: PortOneWebhookPayload;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return new Response(JSON.stringify({ error: 'INVALID_JSON' }), {
      status: 400,
      headers: { 'content-type': 'application/json' },
    });
  }

  const mapped = mapPortOneWebhookEvent(payload);
  if (!mapped) {
    // 이 앱이 추적하지 않는 이벤트 타입(Ready/PayPending/Confirm/VirtualAccountIssued/
    // DisputeCreated/DisputeResolved/CancelPending/BillingKey.* 등)이거나 data.paymentId가 없는
    // 경우 — 재시도를 유발하지 않도록 200으로만 ack하고 RPC는 호출하지 않는다.
    return new Response(JSON.stringify({ received: true, ignored: payload.type }), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  }

  // 서명 검증을 통과했으므로 webhook-id는 non-null이 보장된다. 포트원(Svix 호환)은 동일 이벤트를
  // 재전송할 때 이 값을 그대로 재사용하므로(재전송 = 같은 메시지 id), process_payment_webhook의
  // webhook_event_id 비교 멱등 처리가 "동일 배달의 재시도"를 정확히 식별한다 — payload 본문 안에는
  // 별도 event_id 필드가 없어(공식 SDK generated 타입 기준) 헤더값을 그대로 쓴다.
  const webhookId = req.headers.get('webhook-id')!;

  const supabaseAdmin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

  const { error } = await supabaseAdmin.rpc('process_payment_webhook', {
    p_pg_order_id: mapped.paymentId,
    p_event_id: webhookId,
    p_status: mapped.status,
    p_transaction_id: mapped.transactionId,
    // 포트원 웹훅 payload에는 실패 사유 필드가 없다(WebhookTransactionDataFailed는 paymentId/storeId/
    // transactionId뿐 — 2026-08-11 공식 SDK 소스로 직접 확인). 사유 텍스트가 필요하면 결제 단건 조회
    // API(GET /payments/{paymentId}, API Secret 필요)를 별도로 호출해야 하며 이번 범위 밖이다.
    p_failed_reason: null,
  });

  if (error) {
    // PAYMENT_NOT_FOUND/INVALID_STATUS 등은 PG 쪽 재시도가 의미 없는 영구 오류라 4xx로,
    // 그 외(일시적 DB 오류 등)는 PG가 재시도할 수 있도록 5xx로 응답한다(PRD 3.2.1 "처리 실패 시
    // 재시도/데드레터 등 운영 가능한 방식으로 기록" — 재시도 여지를 상태 코드로 신호한다).
    const permanent = error.message?.includes('PAYMENT_NOT_FOUND') || error.message?.includes('INVALID_STATUS');
    console.error('process_payment_webhook failed:', error.message);
    return new Response(JSON.stringify({ error: error.message }), {
      status: permanent ? 422 : 500,
      headers: { 'content-type': 'application/json' },
    });
  }

  return new Response(JSON.stringify({ received: true }), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  });
});
