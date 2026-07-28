# 사내 현황판

각 부서 Routine은 작업 시작 시 이 파일을 읽고, 종료 시 아래에 한 줄씩 기록만 추가합니다 (기존 줄 삭제 금지).

형식: `- [날짜] [부서] 상태 - 내용 (관련 파일: outbox/...)`

---

<!-- 아래부터 자동 기록 -->
- [2026-07-27] [개발] 미검증 - 샵 등록/온보딩 화면 구현 (Expo 프로젝트 최초 스캐폴딩 포함) + Supabase `shops` 테이블 마이그레이션 작성 (shop_id 멀티테넌시 기준 컬럼, owner_user_id 기반 RLS, updated_at 트리거). 화면 UI/입력/유효성 검사/에러 처리는 웹 빌드(export)로 직접 렌더링해 확인했으나, 개발 샌드박스의 네트워크 정책상 실제 Supabase 프로젝트 접속이 차단되어 있어 DB insert·RLS 동작·마이그레이션 실제 적용은 미검증. 익명 로그인(Anonymous Sign-ins)도 Supabase 대시보드에서 활성화가 필요함 (관련 파일: app/screens/ShopOnboardingScreen.tsx, app/store/useShopOnboardingStore.ts, supabase/migrations/0001_create_shops.sql, supabase/README.md, inbox/design-request-2026-07-27.md, inbox/legal-request-2026-07-27.md)
- [2026-07-27] [디자인] 완료 - 샵 등록/온보딩 화면(ShopOnboardingScreen) 설계 완료 (관련 파일: outbox/design-shop-onboarding-2026-07-27.md, outbox/design-shop-onboarding-2026-07-27.svg)
- [2026-07-28] [개발] 미검증 - 백로그 2번 "예약 캘린더(샵 운영자용)" 구현. `reservations` 테이블(shop_id 멀티테넌시 준수) + `notification_queue` 테이블/트리거(예약 생성·상태변경 시 DB 트리거가 큐에 적재, 앱 코드는 동기 발송 안 함 — 비동기 알림 큐 원칙 준수) 마이그레이션 작성. 앱: `ReservationCalendarScreen`(주간 날짜 스트립 + 날짜별 예약 리스트 + 예약 추가 바텀시트 + 확정/취소 액션), `useReservationStore`, `useAppNavStore`(온보딩 성공 시 캘린더로 이동, 이미 샵이 있으면 앱 시작 시 자동으로 캘린더 진입). `tsc --noEmit` 통과, `expo export --platform web` 번들 성공, Playwright로 실제 화면 렌더링 확인(콘솔 에러 없음, 스크린샷 확인). **중요 발견**: 이번 세션은 (지난 세션과 달리) 실제 Supabase 프로젝트(`gmsslfieztyzoipixsbs`)에 네트워크로 접근 가능했으나, 확인해보니 `shops` 테이블 자체가 아직 생성되어 있지 않았고(0001 마이그레이션 미적용) `anonymous sign-ins`도 여전히 비활성화 상태였습니다 — 즉 어제 "미검증"으로 남긴 온보딩 기능도 실제 DB에는 한 번도 저장된 적이 없습니다. 마이그레이션 3개(0001~0003)를 Supabase 대시보드 SQL Editor에서 순서대로 실행하고 Authentication > Providers에서 Anonymous Sign-ins를 켜야, 온보딩/예약 캘린더 모두 실제로 동작합니다. 이 작업은 REST API(anon key)만으로는 불가능해 이번 세션에서 직접 적용하지 못했습니다 (관련 파일: app/screens/ReservationCalendarScreen.tsx, app/store/useReservationStore.ts, app/store/useAppNavStore.ts, app/lib/currentShop.ts, app/lib/theme.ts, app/types/reservation.ts, app/App.tsx, app/screens/ShopOnboardingScreen.tsx, supabase/migrations/0002_create_reservations.sql, supabase/migrations/0003_create_notification_queue.sql, inbox/design-request-2026-07-28.md, inbox/legal-request-2026-07-28.md)
