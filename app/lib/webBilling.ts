// 샵 구독료 결제 웹 대시보드 링크. product-spec.md 원칙("구독 결제는 웹에서만, 앱은 상태 조회로 제한")에
// 따라 앱은 이 URL로 외부 이동만 시키고 내부에 결제 입력 UI를 두지 않는다.
//
// 2026-08-25 확인/정정: 예전 주석이 이 웹 대시보드를 "백로그 13번"이라 적어뒀는데, product-spec.md의
// 백로그 13번은 실제로는 AdminDashboardScreen(오너용 매출/정산 요약 — 이미 이 앱 안의 화면으로 구현
// 완료됨)이라 이 파일과는 다른 항목이다. 이 결제 웹 대시보드는 docs/prd/10-13-remaining-features.md가
// "기기: 웹 대시보드(관리자/구독 결제)"로만 표시해 둔, 아직 번호가 매겨지지 않은 별도의 웹 프로젝트다
// (이 레포(모바일 앱) 범위 밖 — 별도로 만들어야 함). 이 앱 안에서 구독 결제를 직접 처리하는 방향으로
// 바꾸지 않고 지금 구조(외부 웹 링크로만 유도)를 유지하기로 오민욱님이 확정함(docs/status/dev.md
// 2026-08-25 기록 참고). 실제 웹 대시보드가 배포되면 이 base URL만 실제 도메인으로 교체하면 된다.
const WEB_BILLING_BASE_URL = 'https://dashboard.example.com/billing';

export function buildWebBillingUrl(shopId: string): string {
  return `${WEB_BILLING_BASE_URL}/${shopId}`;
}
