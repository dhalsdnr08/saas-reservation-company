// 포트원(PortOne) V2 결제창 호출 (백로그 12-1번, 2026-08-11 오민욱님 지시로 mock PG를 실제 SDK로 교체).
//
// **보안 원칙(이 파일에서 반드시 지킬 것)**: 여기서는 EXPO_PUBLIC_PORTONE_API_SECRET을 절대 쓰지 않는다.
// `EXPO_PUBLIC_` 접두사가 붙은 환경변수는 Expo가 클라이언트 번들에 그대로 문자열로 박아 넣는 값이라
// 웹에서는 "보기 소스"만 열어도, 네이티브에서도 번들 파일을 풀어보면 누구나 값을 꺼낼 수 있다.
// 포트원 V2 API Secret은 서버 대 서버 REST API 호출(Authorization 헤더)에 쓰는 자격증명이라 클라이언트에
// 넣으면 그 자체로 비밀키 유출이다 — 실수로 넣더라도 이 파일이 참조하지 않으면 최소한 결제 SDK 호출
// 경로로는 새 나가지 않는다. 결제창 호출(`PortOne.requestPayment`)에는 API Secret이 필요 없고
// storeId + channelKey(둘 다 "공개해도 되는" 식별자 — 관리자 콘솔 연동 정보 화면에 그대로 노출됨)만
// 있으면 된다(설치된 `@portone/browser-sdk` 타입 정의 `PaymentRequestBase`로 직접 확인함, API Secret
// 필드 자체가 없음). API Secret이 필요해지는 시점은 서버 쪽에서 결제를 조회/취소하는 REST 호출뿐이고,
// 이 프로젝트에서 그 위치는 `supabase/functions/pg-webhook`(service_role 환경, 클라이언트 번들과 무관)
// 뿐이다 — 자세한 배경은 `docs/status/dev.md` 2026-08-11 기록과 `inbox/legal-request-2026-08-11.md` 참고.
//
// **"클라이언트 단독 처리 금지" 원칙은 이 교체로 전혀 달라지지 않는다**: 이 함수는 결제창을 여닫는 것과
// 결제창 자체가 실패/취소됐는지만 알려줄 뿐, "성공"을 이 응답으로 판단하지 않는다. 성공/실패의 유일한
// 진실은 여전히 `process_payment_webhook`(서버, 웹훅 전용)이 반영한 `payments.status`이고, 클라이언트는
// `get_payment_status` 폴링(usePaymentStore.startPolling, 변경 없음)으로만 그 상태를 읽는다.
import { Platform } from 'react-native';
import * as PortOne from '@portone/browser-sdk/v2';

const STORE_ID = process.env.EXPO_PUBLIC_PORTONE_STORE_ID;
const CHANNEL_KEY = process.env.EXPO_PUBLIC_PORTONE_CHANNEL_KEY;

export const isPortOneConfigured = Boolean(STORE_ID && CHANNEL_KEY);

export interface PortOneCheckoutParams {
  // create_payment_intent RPC가 만든 pg_order_id를 그대로 포트원 paymentId로 재사용한다 —
  // 'ORD-' + uuid(하이픈 제거) 형식이라 포트원의 "영문/숫자만, 고유해야 함" 제약을 그대로 만족하고,
  // 웹훅이 pg_order_id로 payments 행을 다시 찾아야 하므로 두 값이 항상 같아야 한다(별도 매핑 불필요).
  paymentId: string;
  orderName: string;
  amount: number;
  currency: string; // 'KRW' — PaymentIntent.currency를 그대로 전달 (현재 이 프로젝트는 원화만 다룸)
  customerName?: string;
  customerPhone?: string;
}

export type PortOneCheckoutResult = { ok: true } | { ok: false; message: string };

// 결제창 호출은 브라우저 DOM(window/document, script 태그 주입)에 의존하는 방식이라(설치된 SDK 번들
// 확인 결과) React Native 네이티브 런타임에서는 애초에 동작할 수 없다. 이 개발 샌드박스는 웹 export만
// 검증 가능하고, 네이티브(Dev Client) 결제 연동은 포트원의 별도 모바일 SDK가 필요한 후속 작업이라
// 범위 밖으로 명시한다(웹에서만 결제 진행, 그 외 플랫폼은 안내 메시지만 노출).
export async function requestPortOneCheckout(params: PortOneCheckoutParams): Promise<PortOneCheckoutResult> {
  if (Platform.OS !== 'web') {
    return { ok: false, message: '현재 결제는 웹 브라우저에서만 지원돼요. 잠시 후 웹에서 다시 시도해주세요.' };
  }
  if (!isPortOneConfigured) {
    return { ok: false, message: '결제 채널 설정이 완료되지 않았어요. 관리자에게 문의해주세요.' };
  }

  try {
    // requestPayment는 결제창 자체의 실패/취소는 response.code로 알려주지만, CDN 스크립트 로드 실패
    // (오프라인, 네트워크 차단 등)처럼 결제창을 열기도 전에 생기는 문제는 프로미스 reject로 던진다
    // (설치된 SDK 소스의 loadScript 참고) — 이 두 실패 경로를 모두 여기서 흡수해야, 호출부(PaymentStep)가
    // 매번 try/catch를 반복하지 않고 항상 { ok, message } 형태만 다루면 된다.
    const response = await PortOne.requestPayment({
      storeId: STORE_ID!,
      channelKey: CHANNEL_KEY!,
      paymentId: params.paymentId,
      orderName: params.orderName,
      totalAmount: params.amount,
      currency: params.currency as PortOne.PaymentCurrency,
      payMethod: 'CARD',
      customer:
        params.customerName || params.customerPhone
          ? { fullName: params.customerName, phoneNumber: params.customerPhone }
          : undefined,
    });

    // response가 undefined면 결제창이 정상적으로 리디렉션돼 나간 경우(이 프로젝트는 redirectUrl을
    // 설정하지 않으므로 실제로는 항상 팝업/iframe 응답이 옴)이고, response.code가 있으면 결제창 자체가
    // 실패/취소된 것이다. 두 경우 모두 "성공"으로 취급하지 않는다 — 성공 판단은 웹훅 폴링에만 맡긴다.
    if (response?.code) {
      return { ok: false, message: response.message ?? '결제가 취소되었거나 실패했어요.' };
    }
    return { ok: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : '결제창을 여는 중 오류가 발생했어요.';
    return { ok: false, message };
  }
}
