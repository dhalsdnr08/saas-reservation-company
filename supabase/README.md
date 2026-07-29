# Supabase 마이그레이션

`migrations/`의 SQL 파일을 Supabase 프로젝트의 SQL Editor에 순서대로 붙여넣거나, Supabase CLI가 연결되어 있다면 `supabase db push`로 적용하세요.

## 0001_create_shops.sql
- `shops` 테이블 생성. `shops.id`가 이 프로젝트의 shop_id 멀티테넌시 기준 컬럼이며, 앞으로 만들 모든 도메인 테이블(예약, 리뷰 등)은 `shop_id uuid references public.shops(id)` 컬럼을 가져야 한다.
- `owner_user_id`는 `auth.users(id)`를 참조하며 RLS 정책이 `auth.uid() = owner_user_id`로 소유자만 자신의 샵에 접근하도록 제한한다.
- 아직 로그인 화면이 없으므로 앱은 `supabase.auth.signInAnonymously()`로 세션을 만들어 `owner_user_id`를 채운다. **Supabase 대시보드 > Authentication > Providers에서 Anonymous Sign-ins를 켜야 동작한다.**

## 0002_create_reservations.sql
- `reservations` 테이블 생성 (샵 운영자용 예약 캘린더). `shop_id uuid references public.shops(id)`로 멀티테넌시 원칙을 따르며, RLS는 `shops.owner_user_id = auth.uid()`인 샵의 예약만 select/insert/update 가능하도록 제한한다.
- `notification_queue` 테이블 생성. 예약 생성/확정/변경/취소 시 앱 코드가 알림을 직접(동기) 보내지 않고, `reservations` 테이블에 대한 `AFTER INSERT/UPDATE` 트리거(`enqueue_reservation_notification`, `security definer`)가 자동으로 큐에 이벤트를 적재한다. 클라이언트는 큐에 직접 insert/update할 수 없고 자신의 샵 큐만 select(조회/디버깅용)할 수 있다.
- **아직 미검증**: 개발 샌드박스에서는 이 프로젝트의 서비스 롤 키/DB 연결 문자열이 없어 마이그레이션을 직접 적용할 수 없었다. Supabase 대시보드 SQL Editor에서 0001, 0002를 순서대로 실행해야 실제 테이블이 생성된다 (`select * from public.shops limit 1`로 확인했을 때 현재 `public.shops`, `public.reservations` 테이블이 모두 스키마 캐시에 없는 상태 = 아직 적용 전).
- 실제 알림 발송(SMS/푸시 연동)은 이 마이그레이션 범위 밖이며, 백로그의 "알림 큐" 기능에서 큐를 폴링해 발송하는 워커/함수를 별도로 구현해야 한다.

## 0003_customer_reservation_request.sql
- 고객용 예약 신청 화면(백로그 3번)을 위한 공개 뷰/정책 추가.
- `shop_public_profiles` 뷰: `shops`의 `id/name/category`만 노출(전화번호/주소 제외), `anon`/`authenticated`에 select 권한 부여.
- `public_reservation_slots` 뷰: `reservations`의 `shop_id/start_at/end_at/status`만 노출(고객명/연락처/메모 제외, 취소 건은 제외), `anon`/`authenticated`에 select 권한 부여.
- `reservations_insert_public_pending` 정책: 익명(anon)/로그인(authenticated) 사용자가 `status='pending'`으로만 예약을 insert할 수 있도록 허용. 기존 운영자 전용 insert 정책과 permissive하게 OR 결합되므로 운영자 흐름에는 영향 없음.
- `reservations_no_overlap` exclude 제약(`btree_gist` 확장 필요): 같은 샵에서 취소되지 않은 예약끼리 시간대가 겹치면 DB가 거부한다. 동시에 같은 시간대로 여러 건이 신청되는 경합(더블부킹)을 막기 위함.
- **아직 미검증**: 0001·0002와 마찬가지로 개발 샌드박스에 이 프로젝트의 DB 연결 정보가 없어 실제 적용/동작 확인은 못했다. Supabase 대시보드 SQL Editor에서 0001~0003을 순서대로 실행해야 한다.

## 0004_consent_columns.sql
- `outbox/legal-note-2026-07-29.md` 5번 공통 권고사항 반영: 개인정보 동의 여부/시각을 기록하는 컬럼 추가.
- `shops.privacy_agreed_at`, `shops.terms_agreed_at`: 샵 온보딩 화면에서 동의 체크박스를 체크하고 제출한 시각을 기록.
- `reservations.customer_consent_source` (`'operator_entry'` 또는 `'self_service'`), `reservations.customer_consented_at`: 운영자 대리입력/고객 직접입력 중 어느 경로로 동의를 받았는지와 그 시각을 기록.
- 동의 문구 자체는 `docs/legal/consent-templates.md`에서 관리하며 이 마이그레이션은 컬럼만 추가한다.
- **아직 미검증**: 이전 마이그레이션들과 동일하게 개발 샌드박스에서 실제 Supabase 프로젝트에 적용해보지 못했다.
