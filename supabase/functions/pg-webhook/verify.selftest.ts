// 배포 전 로컬 자체 점검 스크립트 — 서명 검증(verifySignature.ts)과 이벤트 매핑(mapWebhookEvent.ts)을
// Deno.serve/Supabase 클라이언트 없이 순수 함수 단위로 검증한다. 이 개발 샌드박스에는 Supabase 배포
// 권한이 없어(supabase/README.md 참고) 실제 배포 후 포트원 웹훅으로 엔드투엔드 확인은 못 했지만,
// 이 스크립트로 서명 검증 로직 자체는 확인했다(2026-08-11).
//
// 실행 방법(세 가지 모두 가능하도록 Deno 전용 API 없이 작성함):
//   - Deno(test):  deno test supabase/functions/pg-webhook/verify.selftest.ts   ← 권장, 케이스별 pass/fail
//   - Deno(run):   deno run supabase/functions/pg-webhook/verify.selftest.ts
//   - Node:        npx tsx supabase/functions/pg-webhook/verify.selftest.ts
// `deno run`/`npx tsx`는 통과하면 "ALL PASSED", 실패 케이스가 있으면 그 목록과 함께 0이 아닌 종료
// 코드로 끝난다. `deno test`는 14개 케이스가 각각 독립된 테스트로 등록되어 실패한 케이스만 실제로
// 빨갛게 표시된다(2026-08-25 이전엔 이 파일에 Deno.test() 블록이 없어 `deno test`를 돌려도
// "0 tests"로 아무것도 검증하지 않으면서 겉보기엔 "ok"로 끝나 착각하기 쉬웠다 — 이번에 고쳤다).
// 배포 전, 그리고 verifySignature.ts/mapWebhookEvent.ts를 고칠 때마다 다시 실행할 것.

import { mapPortOneWebhookEvent } from './mapWebhookEvent.ts';
import { signPortOneWebhookForTest, verifyPortOneWebhookSignature } from './verifySignature.ts';

interface CaseResult {
  pass: boolean;
  detail?: unknown;
}

interface TestCase {
  name: string;
  run: () => Promise<CaseResult> | CaseResult;
}

const SECRET = 'whsec_' + btoa('test-secret-bytes-0123456789');
const WRONG_SECRET = 'whsec_' + btoa('totally-different-secret!!');
const BODY = JSON.stringify({
  type: 'Transaction.Paid',
  timestamp: '2026-08-11T00:00:00.000Z',
  data: { paymentId: 'ORD-abc123', storeId: 'store_1', transactionId: 'txn_1' },
});
const WEBHOOK_ID = 'msg_2yh0EbQBLZlvDdCn5nT8u1v';
const NOW = 1_754_870_400; // 임의의 고정 기준 시각(초) — 아래 케이스들이 이 값 기준 상대 오프셋을 씀

// 각 케이스는 이름 + 검증 로직(run)만 갖는다. 이 배열 하나를 deno test 등록과 수동 리포트 루프
// (main, 아래) 양쪽에서 그대로 재사용해 로직이 두 곳에서 따로 관리되지 않게 한다.
const cases: TestCase[] = [
  {
    name: '유효한 서명 + 유효 시각 → ok:true',
    run: async () => {
      const ts = String(NOW);
      const sig = await signPortOneWebhookForTest(SECRET, BODY, WEBHOOK_ID, ts);
      const result = await verifyPortOneWebhookSignature(
        SECRET,
        BODY,
        { webhookId: WEBHOOK_ID, webhookTimestamp: ts, webhookSignature: sig },
        NOW
      );
      return { pass: result.ok === true, detail: result };
    },
  },
  {
    name: '바디 변조 시 → ok:false, NO_MATCHING_SIGNATURE',
    run: async () => {
      const ts = String(NOW);
      const sig = await signPortOneWebhookForTest(SECRET, BODY, WEBHOOK_ID, ts);
      const tamperedBody = BODY.replace('Transaction.Paid', 'Transaction.Refunded_FAKE');
      const result = await verifyPortOneWebhookSignature(
        SECRET,
        tamperedBody,
        { webhookId: WEBHOOK_ID, webhookTimestamp: ts, webhookSignature: sig },
        NOW
      );
      return { pass: result.ok === false && result.reason === 'NO_MATCHING_SIGNATURE', detail: result };
    },
  },
  {
    name: '다른 시크릿으로 만든 서명 → ok:false, NO_MATCHING_SIGNATURE',
    run: async () => {
      const ts = String(NOW);
      const sig = await signPortOneWebhookForTest(WRONG_SECRET, BODY, WEBHOOK_ID, ts);
      const result = await verifyPortOneWebhookSignature(
        SECRET,
        BODY,
        { webhookId: WEBHOOK_ID, webhookTimestamp: ts, webhookSignature: sig },
        NOW
      );
      return { pass: result.ok === false && result.reason === 'NO_MATCHING_SIGNATURE', detail: result };
    },
  },
  {
    name: '5분 초과 과거 타임스탬프 → ok:false, TIMESTAMP_TOO_OLD',
    run: async () => {
      const oldTs = String(NOW - 10 * 60); // 10분 전, 톨러런스(5분) 초과
      const sig = await signPortOneWebhookForTest(SECRET, BODY, WEBHOOK_ID, oldTs);
      const result = await verifyPortOneWebhookSignature(
        SECRET,
        BODY,
        { webhookId: WEBHOOK_ID, webhookTimestamp: oldTs, webhookSignature: sig },
        NOW
      );
      return { pass: result.ok === false && result.reason === 'TIMESTAMP_TOO_OLD', detail: result };
    },
  },
  {
    name: '5분 초과 미래 타임스탬프 → ok:false, TIMESTAMP_TOO_NEW',
    run: async () => {
      const futureTs = String(NOW + 10 * 60);
      const sig = await signPortOneWebhookForTest(SECRET, BODY, WEBHOOK_ID, futureTs);
      const result = await verifyPortOneWebhookSignature(
        SECRET,
        BODY,
        { webhookId: WEBHOOK_ID, webhookTimestamp: futureTs, webhookSignature: sig },
        NOW
      );
      return { pass: result.ok === false && result.reason === 'TIMESTAMP_TOO_NEW', detail: result };
    },
  },
  {
    name: '헤더 전부 누락 → ok:false, MISSING_HEADERS',
    run: async () => {
      const result = await verifyPortOneWebhookSignature(
        SECRET,
        BODY,
        { webhookId: null, webhookTimestamp: null, webhookSignature: null },
        NOW
      );
      return { pass: result.ok === false && result.reason === 'MISSING_HEADERS', detail: result };
    },
  },
  {
    name: '시크릿 미설정 → ok:false, MISSING_SECRET',
    run: async () => {
      const ts = String(NOW);
      const sig = await signPortOneWebhookForTest(SECRET, BODY, WEBHOOK_ID, ts);
      const result = await verifyPortOneWebhookSignature(
        undefined,
        BODY,
        { webhookId: WEBHOOK_ID, webhookTimestamp: ts, webhookSignature: sig },
        NOW
      );
      return { pass: result.ok === false && result.reason === 'MISSING_SECRET', detail: result };
    },
  },
  {
    name: '공백 구분 다중 서명 중 하나만 일치 → ok:true',
    run: async () => {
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
      return { pass: result.ok === true, detail: result };
    },
  },
  {
    name: 'Transaction.Paid → status=paid, paymentId/transactionId 보존',
    run: () => {
      const mapped = mapPortOneWebhookEvent({
        type: 'Transaction.Paid',
        data: { paymentId: 'ORD-1', transactionId: 'txn-1' },
      });
      return {
        pass: JSON.stringify(mapped) === JSON.stringify({ status: 'paid', paymentId: 'ORD-1', transactionId: 'txn-1' }),
        detail: mapped,
      };
    },
  },
  {
    name: 'Transaction.Failed → status=failed',
    run: () => {
      const mapped = mapPortOneWebhookEvent({ type: 'Transaction.Failed', data: { paymentId: 'ORD-2' } });
      return { pass: mapped?.status === 'failed', detail: mapped };
    },
  },
  {
    name: 'Transaction.Cancelled → status=refunded',
    run: () => {
      const mapped = mapPortOneWebhookEvent({ type: 'Transaction.Cancelled', data: { paymentId: 'ORD-3' } });
      return { pass: mapped?.status === 'refunded', detail: mapped };
    },
  },
  {
    name: 'Transaction.PartialCancelled → status=refunded',
    run: () => {
      const mapped = mapPortOneWebhookEvent({ type: 'Transaction.PartialCancelled', data: { paymentId: 'ORD-4' } });
      return { pass: mapped?.status === 'refunded', detail: mapped };
    },
  },
  {
    name: '추적하지 않는 타입(Transaction.Ready) → null(ack만, RPC 호출 안 함)',
    run: () => {
      const mapped = mapPortOneWebhookEvent({ type: 'Transaction.Ready', data: { paymentId: 'ORD-5' } });
      return { pass: mapped === null, detail: mapped };
    },
  },
  {
    name: 'data.paymentId 없으면 → null(설령 type이 유효해도)',
    run: () => {
      const mapped = mapPortOneWebhookEvent({ type: 'Transaction.Paid', data: {} });
      return { pass: mapped === null, detail: mapped };
    },
  },
];

// `deno test`에서만 실질적으로 동작한다 — `deno run`/`npx tsx`에서는 Deno.test가 없거나(Node) 있어도
// 테스트 콜렉션 모드가 아니라서(`deno run`) 등록만 되고 실행되지 않는 no-op이라 아래 main()의 수동
// 리포트 루프와 출력이 겹치지 않는다.
declare const Deno: { test?: (name: string, fn: () => unknown) => void } | undefined;
if (typeof Deno !== 'undefined' && typeof Deno.test === 'function') {
  for (const c of cases) {
    Deno.test(c.name, async () => {
      const { pass, detail } = await c.run();
      if (!pass) {
        throw new Error(`FAILED: ${c.name}${detail !== undefined ? ` — ${JSON.stringify(detail)}` : ''}`);
      }
    });
  }
}

async function main() {
  let failures = 0;
  for (const c of cases) {
    const { pass, detail } = await c.run();
    if (pass) {
      console.log(`✓ ${c.name}`);
    } else {
      failures++;
      console.error(`✗ ${c.name}`, detail !== undefined ? detail : '');
    }
  }

  console.log(`\n${cases.length - failures}/${cases.length} passed`);
  if (failures > 0) {
    console.error(`\n${failures} FAILED`);
    // @ts-ignore - Deno/Node 양쪽에서 동작하는 최소 종료 코드 설정
    (globalThis as any).process ? ((globalThis as any).process.exitCode = 1) : Deno.exit(1);
  } else {
    console.log('\nALL PASSED');
  }
}

// import.meta.main은 `deno run`에서 true, `deno test`에서는 false, Node/tsx에서는 프로퍼티 자체가
// 없어 undefined다. "false가 아니면 실행"으로 두면 `deno run`/`npx tsx`에서는 지금까지와 동일하게
// main()이 돌고, `deno test`에서만 이 수동 루프를 건너뛰어 위 Deno.test() 등록과 중복 실행되지 않는다.
if ((import.meta as { main?: boolean }).main !== false) {
  main();
}