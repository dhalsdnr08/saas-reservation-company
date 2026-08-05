# 법무 검토 요청 (2026-08-04, 개발 부서)

## 배경
백로그 11번 "리뷰/평점 관리"를 구현했습니다 (`ReviewSubmitScreen`(고객용, `?review_token=...` 링크), `ReviewsScreen`(오너/직원용,
설정 > 리뷰 관리), 마이그레이션 `0010_reviews.sql`). 고객이 방문 완료 후 별점(1~5)과 자유 텍스트 코멘트를 남기고, 오너가 답글을
작성하는 기능입니다. 디자인 조율 문서(`outbox/review-design-reconciliation-2026-08-03.md`)와 PRD(`docs/prd/10-13-remaining-features.md`
2절)를 따랐으며, 두 디자인 산출물(`outbox/design-reviews-2026-08-02.md` 6절, `outbox/design-review-rating-2026-08-01.md` 4-1절)
모두 동일한 법무 우려를 남겨뒀던 부분입니다.

## 질의
1. 리뷰 코멘트는 고객이 새로 작성하는 자유 텍스트 의견 데이터입니다. `docs/legal/consent-templates.md` 2절(고객용 예약 신청
   동의 문구)의 "예약 신청 확인 및 안내" 목적 범위에 이 코멘트 수집·공개가 포함된다고 볼 수 있는지, 아니면 CRM(5절) 때처럼
   별도 목적을 동의 문구에 추가해야 하는지?
2. 이번 1차 구현은 리뷰 작성 화면에 별도 동의 체크박스를 두지 않고, "작성한 리뷰는 이 샵의 다른 고객에게 공개돼요. 작성자
   이름은 일부만 표시돼요 (예: 김ㅇㅇ)."라는 안내 문구만 노출합니다(디자인 문서의 판단을 그대로 따름). `docs/product-spec.md`의
   비타협 원칙("개인정보 수집 화면엔 반드시 동의 체크박스")에 비춰볼 때 이 방식이 허용되는지, 아니면 체크박스로 보강해야
   하는지?
3. 리뷰 본문에 고객이 건강정보 등 민감정보를 자유롭게 적을 가능성(기존 예약 메모 사례와 유사)이 있는데, 별도 안내 문구나
   필터링이 필요한지?
4. 오너 답글은 리뷰에 종속된 별도 텍스트 필드로 저장되며 고객이 조회할 수 있습니다(이번 화면 자체는 공개 진열 화면이 아니라
   운영자 내부 조회/답글 화면만 구현했고, 리뷰 목록이 실제로 다른 고객에게 공개되는 화면은 아직 없습니다 — 3-5절 안내 문구는
   향후 공개를 전제로 미리 정직하게 알려둔 것입니다). 답글 작성 자체에 별도 동의/고지가 필요한지?

## 참고
- 관련 파일: `app/screens/ReviewSubmitScreen.tsx`, `app/screens/ReviewsScreen.tsx`, `app/store/useReviewSubmitStore.ts`,
  `app/store/useReviewsStore.ts`, `supabase/migrations/0010_reviews.sql`
- 회신 전까지는 기존 관례(CRM `inbox/legal-request-2026-07-31.md`, SMS `inbox/legal-request-2026-08-03.md`)와 동일하게
  정식 프로덕션 공개는 보류를 권장합니다.
