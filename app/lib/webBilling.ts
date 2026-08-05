// 샵 구독료 결제 웹 대시보드 링크. product-spec.md 원칙("구독 결제는 웹에서만, 앱은 상태 조회로 제한")에
// 따라 앱은 이 URL로 외부 이동만 시키고 내부에 결제 입력 UI를 두지 않는다. 실제 웹 대시보드(백로그 13번과
// 함께 다룰 예정)가 배포되면 이 base URL만 실제 도메인으로 교체하면 된다.
const WEB_BILLING_BASE_URL = 'https://dashboard.example.com/billing';

export function buildWebBillingUrl(shopId: string): string {
  return `${WEB_BILLING_BASE_URL}/${shopId}`;
}
