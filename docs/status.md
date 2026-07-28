# 사내 현황판

각 부서 Routine은 작업 시작 시 이 파일을 읽고, 종료 시 아래에 한 줄씩 기록만 추가합니다 (기존 줄 삭제 금지).

형식: `- [날짜] [부서] 상태 - 내용 (관련 파일: outbox/...)`

---

<!-- 아래부터 자동 기록 -->
- [2026-07-27] [개발] 미검증 - 샵 등록/온보딩 화면 구현 (Expo 프로젝트 최초 스캐폴딩 포함) + Supabase `shops` 테이블 마이그레이션 작성 (shop_id 멀티테넌시 기준 컬럼, owner_user_id 기반 RLS, updated_at 트리거). 화면 UI/입력/유효성 검사/에러 처리는 웹 빌드(export)로 직접 렌더링해 확인했으나, 개발 샌드박스의 네트워크 정책상 실제 Supabase 프로젝트 접속이 차단되어 있어 DB insert·RLS 동작·마이그레이션 실제 적용은 미검증. 익명 로그인(Anonymous Sign-ins)도 Supabase 대시보드에서 활성화가 필요함 (관련 파일: app/screens/ShopOnboardingScreen.tsx, app/store/useShopOnboardingStore.ts, supabase/migrations/0001_create_shops.sql, supabase/README.md, inbox/design-request-2026-07-27.md, inbox/legal-request-2026-07-27.md)
- [2026-07-27] [디자인] 완료 - 샵 등록/온보딩 화면(ShopOnboardingScreen) 설계 완료 (관련 파일: outbox/design-shop-onboarding-2026-07-27.md, outbox/design-shop-onboarding-2026-07-27.svg)
- [2026-07-27] [개발] 미검증 - 예약 캘린더(샵 운영자용) 화면 구현: 날짜별(이전/다음 날 이동) 예약 리스트 조회, 신규 예약 등록(고객명/전화번호/서비스명/시작시각/소요시간/메모), 예약 상태 변경(대기→확정/취소). 앱 진입 시 온보딩 완료 여부에 따라 온보딩 화면 ↔ 예약 캘린더 화면을 자동 라우팅하도록 `App.tsx` 개편. Supabase `reservations`, `notification_queue` 테이블 마이그레이션(`0002_create_reservations.sql`) 작성: shop_id 멀티테넌시, shops.owner_user_id 기반 RLS에 더해 예약 생성/확정/변경/취소 시 DB 트리거가 알림을 큐에만 적재하도록 구현해 "비동기 알림 큐" 원칙을 앱 코드가 우회할 수 없게 DB 레벨에서 강제함. 타입체크와 웹 export 빌드는 통과했고, 화면 렌더링·날짜 이동·예약 등록/상태 변경 인터랙션은 Supabase REST 호출을 모킹한 헤드리스 브라우저(Playwright) 테스트로 확인. 다만 이번에도 개발 샌드박스에 이 프로젝트의 서비스 롤 키/DB 연결 정보가 없어 0001·0002 마이그레이션을 실제 프로젝트에 적용하지 못했음을 재확인(`public.shops`, `public.reservations` 테이블이 아직 스키마 캐시에 없음) — 참고로 이번 실행에서는 REST anon 요청 자체는 실제로 도달했으므로(테이블 없음 오류 응답 수신) 전날 기록된 "네트워크 차단" 추정과 달리 순수 네트워크 정책 문제는 아니고 서비스 롤 키 부재가 원인으로 보임. 그래서 실제 DB insert·RLS·트리거 동작은 여전히 미검증. (관련 파일: app/App.tsx, app/screens/ReservationCalendarScreen.tsx, app/screens/ShopOnboardingScreen.tsx, app/store/useReservationCalendarStore.ts, app/store/useCurrentShopStore.ts, app/lib/date.ts, app/types/reservation.ts, app/types/shop.ts, supabase/migrations/0002_create_reservations.sql, supabase/README.md, inbox/design-request-2026-07-27.md, inbox/legal-request-2026-07-27.md)
- [2026-07-27] [운영] 완료 - 일일 보고서 작성, 다음 기능 제안 완료 (관련 파일: outbox/daily-report-2026-07-27.md, topic/next-feature-suggestion.md)
- [2026-07-28] [디자인] 완료 - 고객용 예약 신청 화면(CustomerReservationRequestScreen) 설계 완료 — inbox에 대기 중인 디자인 요청이 없어 백로그 3번을 선제 설계함. 샵/예약 정보 공개 조회(RLS) 선행 필요 사항을 개발 참고로 명시함 (관련 파일: outbox/design-customer-reservation-request-2026-07-28.md, outbox/design-customer-reservation-request-2026-07-28.svg)
