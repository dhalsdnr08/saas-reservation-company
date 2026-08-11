// 배포 전 로컬 자체 점검 스크립트 — 서명 검증(verifySignature.ts)과 이벤트 매핑(mapWebhookEvent.ts)을
// Deno.serve/Supabase 클라이언트 없이 순수 함수 단위로 검증한다. 이 개발 샌드박스에는 Supabase 배포
// 권한이 없어(supabase/README.md 참고) 실제 배포 후 포트원 웹훅으로 엔드투엔드 확인은 못 했지만,
// 이 스크립트로 서명 검증 로직 자체는 확인했다(2026-08-11).
//
// 실행 방법(둘 다 가능하도록 Deno 전용 API 없이 작성함):
//   - Node:  npx tsx supabase/functions/pg-webhook/verify.selftest.ts
//   - Deno:  deno run supabase/functions/pg-webhook/verify.selftest.ts
// 통과하면 "ALL PASSED", 실패한 케이스가 있으면 그 목록과 함께 0이 아닌 종료 코드로 끝난다.
// 배포 전, 그리고 verifySignature.ts/mapWebhookEvent.ts를 고칠 때마다 다시 실행할 것.

import { mapPortOneWebhookEvent } from './mapWebhookEvent.ts';
import { signPortOneWebhookForTest, verifyPortOneWebhookSignature } from './verifySignature.ts';

let failures = 0;
let total = 0;

function check(name: string, condition: boolean, detail?: unknown) {
  total++;
  if (condition) {
    console.log(`✓ ${name}`);
  } else {
    failures++;
    console.error(`✗ ${name}`, detail !== undefined ? detail : '');
  }
}

async function main() {
  const SECRET = 'whsec_' + btoa('test-secret-bytes-0123456789');
  const WRONG_SECRET = 'whsec_' + btoa('totally-different-secret!!');
  const BODY = JSON.stringify({
    type: 'Transaction.Paid',
    timestamp: '2026-08-11T00:00:00.000Z',
    data: { paymentId: 'ORD-abc123', storeId: 'store_1', transactionId: 'txn_1' },
  });
  const WEBHOOK_ID = 'msg_2yh0EbQBLZlvDdCn5nT8u1v';
  const NOW = 1_754_870_400; // 임의의 고정 기준 시각(초) — 아래 케이스들이 이 값 기준 상대 오프셋을 씀

  // ── 1. 정상 서명 → 통과 ──────────────────────────────────────────────
  {
    const ts = String(NOW);
    const sig = await signPortOneWebhookForTest(SECRET, BODY, WEBHOOK_ID, ts);
    const result = await verifyPortOneWebhookSignature(
      SECRET,
      BODY,
      { webhookId: WEBHOOK_ID, webhookTimestamp: ts, webhookSignature: sig },
      NOW
    );
    check('유효한 서명 + 유효 시각 → ok:true', result.ok === true, result);
  }

  // ── 2. 바디 변조(금액/상태 위조 시도) → 거부 ──────────────────────────
  {
    const ts = String(NOW);
    const sig = await signPortOneWebhookForTest(SECRET, BODY, WEBHOOK_ID, ts);
    const tamperedBody = BODY.replace('Transaction.Paid', 'Transaction.Refunded_FAKE');
    const result = await verifyPortOneWebhookSignature(
      SECRET,
      tamperedBody,
      { webhookId: WEBHOOK_ID, webhookTimestamp: ts, webhookSignature: sig },
      NOW
    );
    check(
      '바디 변조 시 → ok:false, NO_MATCHING_SIGNATURE',
      result.ok === false && result.reason === 'NO_MATCHING_SIGNATURE',
      result
    );
  }

  // ── 3. 잘못된 시크릿으로 서명 → 거부 ─────────────────────────────────
  {
    const ts = String(NOW);
    const sig = await signPortOneWebhookForTest(WRONG_SECRET, BODY, WEBHOOK_ID, ts);
    const result = await verifyPortOneWebhookSignature(
      SECRET,
      BODY,
      { webhookId: WEBHOOK_ID, webhookTimestamp: ts, webhookSignature: sig },
      NOW
    );
    check(
      '다른 시크릿으로 만든 서명 → ok:false, NO_MATCHING_SIGNATURE',
      result.ok === false && result.reason === 'NO_MATCHING_SIGNATURE',
      result
    );
  }

  // ── 4. 오래된 타임스탬프(리플레이 공격 가정) → 거부 ───────────────────
  {
    const oldTs = String(NOW - 10 * 60); // 10분 전, 톨러런스(5분) 초과
    const sig = await signPortOneWebhookForTest(SECRET, BODY, WEBHOOK_ID, oldTs);
    const result = await verifyPortOneWebhookSignature(
      SECRET,
      BODY,
      { webhookId: WEBHOOK_ID, webhookTimestamp: oldTs, webhookSignature: sig },
      NOW
    );
    check('5분 초과 과거 타임스탬프 → ok:false, TIMESTAMP_TOO_OLD', result.ok === false && result.reason === 'TIMESTAMP_TOO_OLD', result);
  }

  // ── 5. 미래 타임스탬프 → 거부 ────────────────────────────────────────
  {
    const futureTs = String(NOW + 10 * 60);
    const sig = await signPortOneWebhookForTest(SECRET, BODY, WEBHOOK_ID, futureTs);
    const result = await verifyPortOneWebhookSignature(
      SECRET,
      BODY,
      { webhookId: WEBHOOK_ID, webhookTimestamp: futureTs, webhookSignature: sig },
      NOW
    );
    check(
      '5분 초과 미래 타임스탬프 → ok:false, TIMESTAMP_TOO_NEW',
      result.ok === false && result.reason === 'TIMESTAMP_TOO_NEW',
      result
    );
  }

  // ── 6. 헤더 누락 → 거부 ──────────────────────────────────────────────
  {
    const result = await verifyPortOneWebhookSignature(
      SECRET,
      BODY,
      { webhookId: null, webhookTimestamp: null, webhookSignature: null },
      NOW
    );
    check('헤더 전부 누락 → ok:false, MISSING_HEADERS', result.ok === false && result.reason === 'MISSING_HEADERS', result);
  }

  // ── 7. 시크릿 미설정(PG_WEBHOOK_SECRET 없음) → 거부 ───────────────────
  {
    const ts = String(NOW);
    const sig = await signPortOneWebhookForTest(SECRET, BODY, WEBHOOK_ID, ts);
    const result = await verifyPortOneWebhookSignature(
      undefined,
      BODY,
      { webhookId: WEBHOOK_ID, webhookTimestamp: ts, webhookSignature: sig },
      NOW
    );
    check('시크릿 미설정 → ok:false, MISSING_SECRET', result.ok === false && result.reason === 'MISSING_SECRET', result);
  }

  // ── 8. 시크릿 로테이션(공백으로 구분된 여러 서명 후보 중 하나만 일치) → 통과 ──
  {
    const ts = String(NOW);
    const validSig = await signPortOneWebhookForTest(SECRET, BODY, WEBHOOK_ID, ts);
    const decoySig = await signPortOneWebhookForTest(WRONG_SECRET, BODY, WEBHOOK_ID, ts);
    const combined = `${decoySig} ${validSig}`; // 로테이션 중엔 신/구 시크릿 서명이 함께 올 수 있음
    const result = await verifyPortOneWebhookSignature(
      SECRET,
      BODY,
      { webhookId: WEBHOOK_ID, webhookTimestamp: ts, webhookSignature: combined },
      NOW
    );
    check('공백 구분 다중 서명 중 하나만 일치 → ok:true', result.ok === true, result);
  }

  // ── 9~14. 이벤트 타입 매핑 ───────────────────────────────────────────
  check(
    'Transaction.Paid → status=paid, paymentId/transactionId 보존',
    JSON.stringify(
      mapPortOneWebhookEvent({
        type: 'Transaction.Paid',
        data: { paymentId: 'ORD-1', transactionId: 'txn-1' },
      })
    ) === JSON.stringify({ status: 'paid', paymentId: 'ORD-1', transactionId: 'txn-1' })
  );
  check(
    'Transaction.Failed → status=failed',
    mapPortOneWebhookEvent({ type: 'Transaction.Failed', data: { paymentId: 'ORD-2' } })?.status === 'failed'
  );
  check(
    'Transaction.Cancelled → status=refunded',
    mapPortOneWebhookEvent({ type: 'Transaction.Cancelled', data: { paymentId: 'ORD-3' } })?.status === 'refunded'
  );
  check(
    'Transaction.PartialCancelled → status=refunded',
    mapPortOneWebhookEvent({ type: 'Transaction.PartialCancelled', data: { paymentId: 'ORD-4' } })?.status === 'refunded'
  );
  check(
    '추적하지 않는 타입(Transaction.Ready) → null(ack만, RPC 호출 안 함)',
    mapPortOneWebhookEvent({ type: 'Transaction.Ready', data: { paymentId: 'ORD-5' } }) === null
  );
  check(
    'data.paymentId 없으면 → null(설령 type이 유효해도)',
    mapPortOneWebhookEvent({ type: 'Transaction.Paid', data: {} }) === null
  );

  console.log(`\n${total - failures}/${total} passed`);
  if (failures > 0) {
    console.error(`\n${failures} FAILED`);
    // @ts-ignore - Deno/Node 양쪽에서 동작하는 최소 종료 코드 설정
    (globalThis as any).process ? ((globalThis as any).process.exitCode = 1) : Deno.exit(1);
  } else {
    console.log('\nALL PASSED');
  }
}

main();
