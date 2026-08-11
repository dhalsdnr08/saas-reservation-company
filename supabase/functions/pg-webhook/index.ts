// PG 결제 웹훅 수신 Edge Function (백로그 12번, docs/prd/10-13-remaining-features.md 3.2절).
//
// 이 함수만이 supabase/migrations/0011_payments.sql의 process_payment_webhook()을 호출할 수 있다
// (그 함수는 anon/authenticated에 grant execute를 주지 않았고, 이 함수는 SUPABASE_SERVICE_ROLE_KEY로
// 클라이언트를 만들어 서버 권한으로만 호출한다). 즉 "결제 성공"을 만들어낼 수 있는 유일한 경로가
// 이 파일이며, 그마저도 아래 서명 검증을 통과해야 한다 — 클라이언트(앱)는 이 경로에 접근할 방법이 없다.
//
// 서명 검증: PG사가 보내는 X-PG-Signature 헤더 = HMAC-SHA256(raw body, PG_WEBHOOK_SECRET)의 hex.
// 실제 사용할 PG(토스페이먼츠/아임포트/카카오페이 등)가 정해지면 그 PG의 서명 스킴에 맞춰
// 이 검증 로직만 교체하면 되고, process_payment_webhook 호출부는 그대로 재사용 가능하도록 분리했다.
//
// **TODO(2026-08-11, 포트원 V2 결제창 연동 시 확인)**: 백로그 12-1이 포트원(PortOne) V2로 결정되면서
// 클라이언트 결제창 호출(app/lib/portone.ts)은 실제 SDK로 교체했지만, 이 파일의 검증 로직은 아직
// 그대로다. 포트원 V2 웹훅은 X-PG-Signature 한 헤더가 아니라 webhook-id/webhook-timestamp/
// webhook-signature 3개 헤더를 쓰는 별도 스킴이라(공식 @portone/server-sdk의 Webhook.verify 참고)
// 아래 verifySignature()는 지금 상태로는 포트원 실제 웹훅을 검증하지 못한다 — 배포 직전에 반드시
// 포트원 스킴에 맞게 재작성할 것. 이 개발 샌드박스에는 Edge Function 배포 권한이 없어 재작성 자체를
// 검증할 방법이 없어 이번 사이클 범위 밖으로 남겼다(supabase/README.md 0011_payments.sql 절 참고).
//
// 배포/설정(사람이 해야 함, 이 개발 샌드박스에는 서비스 롤 키/Supabase CLI 배포 권한이 없어 미검증):
//   1. supabase functions deploy pg-webhook
//   2. supabase secrets set PG_WEBHOOK_SECRET=<PG사가 발급한 웹훅 서명 시크릿>
//   3. 선택한 PG사 대시보드에 이 함수의 URL(https://<project>.supabase.co/functions/v1/pg-webhook)을
//      웹훅 엔드포인트로 등록

import { createClient } from 'jsr:@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const WEBHOOK_SECRET = Deno.env.get('PG_WEBHOOK_SECRET');

interface PgWebhookPayload {
  event_id: string;
  pg_order_id: string;
  status: 'paid' | 'failed' | 'cancelled' | 'refunded';
  transaction_id?: string;
  failed_reason?: string;
}

async function verifySignature(rawBody: string, signatureHeader: string | null): Promise<boolean> {
  if (!WEBHOOK_SECRET) return false;
  if (!signatureHeader) return false;

  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(WEBHOOK_SECRET),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signatureBytes = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(rawBody));
  const expectedHex = Array.from(new Uint8Array(signatureBytes))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  // 타이밍 공격을 줄이기 위해 길이가 같을 때만 상수시간 비교, 다르면 즉시 false.
  if (expectedHex.length !== signatureHeader.length) return false;
  let mismatch = 0;
  for (let i = 0; i < expectedHex.length; i++) {
    mismatch |= expectedHex.charCodeAt(i) ^ signatureHeader.charCodeAt(i);
  }
  return mismatch === 0;
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405 });
  }

  const rawBody = await req.text();
  const signatureHeader = req.headers.get('x-pg-signature');

  const isValid = await verifySignature(rawBody, signatureHeader);
  if (!isValid) {
    // 서명 검증 실패는 클라이언트/공격자가 임의로 결제 성공을 위조하려는 시도일 수 있으므로
    // 상세 사유를 응답 본문에 노출하지 않는다.
    return new Response(JSON.stringify({ error: 'INVALID_SIGNATURE' }), {
      status: 401,
      headers: { 'content-type': 'application/json' },
    });
  }

  let payload: PgWebhookPayload;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return new Response(JSON.stringify({ error: 'INVALID_JSON' }), {
      status: 400,
      headers: { 'content-type': 'application/json' },
    });
  }

  if (!payload.event_id || !payload.pg_order_id || !payload.status) {
    return new Response(JSON.stringify({ error: 'MISSING_FIELDS' }), {
      status: 400,
      headers: { 'content-type': 'application/json' },
    });
  }

  const supabaseAdmin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

  const { error } = await supabaseAdmin.rpc('process_payment_webhook', {
    p_pg_order_id: payload.pg_order_id,
    p_event_id: payload.event_id,
    p_status: payload.status,
    p_transaction_id: payload.transaction_id ?? null,
    p_failed_reason: payload.failed_reason ?? null,
  });

  if (error) {
    // PAYMENT_NOT_FOUND 등은 PG 쪽 재시도가 의미 없는 영구 오류라 4xx로, 그 외는 PG가 재시도할 수 있도록 5xx로 응답한다.
    const permanent = error.message?.includes('PAYMENT_NOT_FOUND') || error.message?.includes('INVALID_STATUS');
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
