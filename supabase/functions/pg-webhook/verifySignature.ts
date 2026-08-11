// 포트원(PortOne) V2 웹훅 서명 검증 — Svix 호환 스킴을 그대로 이식했다.
//
// **왜 자체 구현인가(공식 @portone/server-sdk를 쓰지 않은 이유)**: 이 개발 샌드박스는 jsr.io로 나가는
// 아웃바운드가 프록시에서 차단돼 있어(2026-08-11 확인, `curl https://jsr.io/...` → 403) `jsr:@portone/server-sdk`를
// 실제로 임포트해 동작을 이 자리에서 검증할 방법이 없었다. 대신 GitHub 원본 소스를 직접 읽어(아래 근거)
// 알고리즘을 그대로 이식했다 — (a) 배포 시점에 jsr 해석이 실패할 리스크를 없애고(자체완결),
// (b) Deno 없이도 이 파일 하나만 Node/tsx로 바로 import해 서명 검증 로직을 격리 테스트할 수 있게 했다
// (전역 `crypto.subtle`/`TextEncoder`/`atob`/`btoa`만 쓰고 Deno 전용 API는 없음 — Deno·Node 양쪽에서 동일하게 동작).
// Supabase Edge Function 배포 환경에서 jsr 해석이 실제로 안정적이라고 확인되면, 이 파일을
// `import { Webhook } from 'jsr:@portone/server-sdk'` 호출로 교체하는 것도 유효한 후속 개선이다.
//
// 근거(2026-08-11, 공식 리포지토리 원본 소스 직접 열람 — 이 프로젝트가 실제로 쓰는 버전은 확인 못 했으나
// 아래는 2026-08-11 기준 main 브랜치 최신 소스, package.json 버전 0.20.0):
//   - 헤더/알고리즘: https://github.com/portone-io/server-sdk/blob/main/javascript/src/webhook.ts
//   - payload 타입(Transaction.Paid/Failed/Cancelled/PartialCancelled 등):
//     https://github.com/portone-io/server-sdk/tree/main/javascript/src/generated/webhook
//   - 공식 한글 가이드(이 샌드박스에서 접근 차단, 사람이 재확인 권장):
//     https://developers.portone.io/opi/ko/integration/webhook/readme-v2?v=v2
//
// 알고리즘 요약:
//   1. 요청 헤더 3개: `webhook-id`, `webhook-timestamp`(유닉스 초), `webhook-signature`.
//   2. 서명 대상 문자열 = `${webhook-id}.${webhook-timestamp}.${rawBody}` (raw body는 JSON.parse 이전 원문).
//   3. secret은 `whsec_` 접두어를 제거한 뒤 base64 디코드해 얻은 바이트를 HMAC-SHA256 키로 쓴다.
//   4. `webhook-signature` 헤더는 공백으로 구분된 `v1,<base64서명>` 후보 여러 개일 수 있다(시크릿 로테이션
//      대응) — 그중 하나라도 상수시간 비교로 일치하면 통과.
//   5. `webhook-timestamp`가 현재 시각 ±5분(포트원/Svix 표준 톨러런스)을 벗어나면 재전송 공격으로 간주해 거부.

export interface PortOneWebhookHeaders {
  webhookId: string | null;
  webhookTimestamp: string | null;
  webhookSignature: string | null;
}

export type VerifyFailureReason =
  | 'MISSING_SECRET'
  | 'MISSING_HEADERS'
  | 'INVALID_TIMESTAMP'
  | 'TIMESTAMP_TOO_OLD'
  | 'TIMESTAMP_TOO_NEW'
  | 'NO_MATCHING_SIGNATURE';

export type VerifyResult = { ok: true } | { ok: false; reason: VerifyFailureReason };

const TOLERANCE_SECONDS = 5 * 60;
const SECRET_PREFIX = 'whsec_';

function base64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

function bytesToBase64(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

// 길이가 다르면 즉시 false(길이 비교 자체는 타이밍에 실질적 영향이 없다 — Svix 원본 구현과 동일 절충),
// 같으면 전체를 훑어 XOR 누적으로 비교해 "몇 번째 바이트에서 달랐는지"가 시간차로 새지 않게 한다.
function timingSafeEqualBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

async function hmacSha256Base64(secretBytes: Uint8Array, message: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', secretBytes as BufferSource, { name: 'HMAC', hash: 'SHA-256' }, false, [
    'sign',
  ]);
  const sigBuf = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message));
  return bytesToBase64(new Uint8Array(sigBuf));
}

export async function verifyPortOneWebhookSignature(
  secret: string | undefined,
  rawBody: string,
  headers: PortOneWebhookHeaders,
  // 테스트에서 시각을 고정할 수 있도록 주입 가능하게 둔다(기본값은 실제 현재 시각).
  nowSeconds: number = Math.floor(Date.now() / 1000)
): Promise<VerifyResult> {
  if (!secret) return { ok: false, reason: 'MISSING_SECRET' };

  const { webhookId, webhookTimestamp, webhookSignature } = headers;
  if (!webhookId || !webhookTimestamp || !webhookSignature) {
    return { ok: false, reason: 'MISSING_HEADERS' };
  }

  const timestampNum = Number(webhookTimestamp);
  if (!Number.isFinite(timestampNum)) return { ok: false, reason: 'INVALID_TIMESTAMP' };
  if (timestampNum < nowSeconds - TOLERANCE_SECONDS) return { ok: false, reason: 'TIMESTAMP_TOO_OLD' };
  if (timestampNum > nowSeconds + TOLERANCE_SECONDS) return { ok: false, reason: 'TIMESTAMP_TOO_NEW' };

  let secretBytes: Uint8Array;
  try {
    secretBytes = base64ToBytes(secret.startsWith(SECRET_PREFIX) ? secret.slice(SECRET_PREFIX.length) : secret);
  } catch {
    // 시크릿 자체가 base64로 디코드되지 않으면(설정 실수 등) 어떤 서명도 일치할 수 없다.
    return { ok: false, reason: 'NO_MATCHING_SIGNATURE' };
  }

  const signedContent = `${webhookId}.${webhookTimestamp}.${rawBody}`;
  const expectedB64 = await hmacSha256Base64(secretBytes, signedContent);
  const expectedBytes = base64ToBytes(expectedB64);

  for (const candidate of webhookSignature.split(' ')) {
    const [version, sigB64] = candidate.split(',');
    if (version !== 'v1' || !sigB64) continue;
    let candidateBytes: Uint8Array;
    try {
      candidateBytes = base64ToBytes(sigB64);
    } catch {
      continue;
    }
    if (timingSafeEqualBytes(expectedBytes, candidateBytes)) {
      return { ok: true };
    }
  }

  return { ok: false, reason: 'NO_MATCHING_SIGNATURE' };
}

// 테스트/로컬 도구용 헬퍼(운영 코드 경로에서는 쓰지 않음) — 유효한 서명 헤더 세트를 만들어준다.
export async function signPortOneWebhookForTest(
  secret: string,
  rawBody: string,
  webhookId: string,
  webhookTimestamp: string
): Promise<string> {
  const secretBytes = base64ToBytes(secret.startsWith(SECRET_PREFIX) ? secret.slice(SECRET_PREFIX.length) : secret);
  const signedContent = `${webhookId}.${webhookTimestamp}.${rawBody}`;
  const sig = await hmacSha256Base64(secretBytes, signedContent);
  return `v1,${sig}`;
}
