// PG 제공사가 아직 정해지지 않아(docs/product-spec.md 백로그 12번 "일반 PG 연동", 제공사 미정)
// 실제 SDK/리다이렉트 URL 대신 자리표시자 체크아웃 URL을 만든다. 실제 PG(토스페이먼츠/아임포트 등)를
// 선택하면 이 함수 하나만 그 PG의 SDK 호출/리다이렉트 URL 생성 로직으로 교체하면 되고, 나머지
// (create_payment_intent -> 외부 이동 -> get_payment_status 폴링 -> 웹훅 확정) 흐름은 그대로 재사용된다.
export function buildMockCheckoutUrl(params: {
  pgOrderId: string;
  amount: number;
  currency: string;
  shopName: string;
}): string {
  const query = new URLSearchParams({
    order_id: params.pgOrderId,
    amount: String(params.amount),
    currency: params.currency,
    shop_name: params.shopName,
  });
  return `https://pg-sandbox.example.com/checkout?${query.toString()}`;
}
