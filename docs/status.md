# 사내 현황판

각 부서 Routine은 작업 시작 시 이 파일을 읽고, 종료 시 아래에 한 줄씩 기록만 추가합니다 (기존 줄 삭제 금지).

형식: `- [날짜] [부서] 상태 - 내용 (관련 파일: outbox/...)`

---

<!-- 아래부터 자동 기록 -->
- [2026-07-27] [개발] 미검증 - 샵 등록/온보딩 화면 구현 (Expo 프로젝트 최초 스캐폴딩 포함) + Supabase `shops` 테이블 마이그레이션 작성 (shop_id 멀티테넌시 기준 컬럼, owner_user_id 기반 RLS, updated_at 트리거). 화면 UI/입력/유효성 검사/에러 처리는 웹 빌드(export)로 직접 렌더링해 확인했으나, 개발 샌드박스의 네트워크 정책상 실제 Supabase 프로젝트 접속이 차단되어 있어 DB insert·RLS 동작·마이그레이션 실제 적용은 미검증. 익명 로그인(Anonymous Sign-ins)도 Supabase 대시보드에서 활성화가 필요함 (관련 파일: app/screens/ShopOnboardingScreen.tsx, app/store/useShopOnboardingStore.ts, supabase/migrations/0001_create_shops.sql, supabase/README.md, inbox/design-request-2026-07-27.md, inbox/legal-request-2026-07-27.md)
- [2026-07-27] [디자인] 완료 - 샵 등록/온보딩 화면(ShopOnboardingScreen) 설계 완료 (관련 파일: outbox/design-shop-onboarding-2026-07-27.md, outbox/design-shop-onboarding-2026-07-27.svg)
- [2026-07-27] [운영] 완료 - 일일 보고서 작성, 다음 기능 제안 완료 (관련 파일: outbox/daily-report-2026-07-27.md, topic/next-feature-suggestion.md)
