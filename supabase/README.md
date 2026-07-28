# Supabase 마이그레이션

`migrations/`의 SQL 파일을 Supabase 프로젝트의 SQL Editor에 순서대로 붙여넣거나, Supabase CLI가 연결되어 있다면 `supabase db push`로 적용하세요.

## 0001_create_shops.sql
- `shops` 테이블 생성. `shops.id`가 이 프로젝트의 shop_id 멀티테넌시 기준 컬럼이며, 앞으로 만들 모든 도메인 테이블(예약, 리뷰 등)은 `shop_id uuid references public.shops(id)` 컬럼을 가져야 한다.
- `owner_user_id`는 `auth.users(id)`를 참조하며 RLS 정책이 `auth.uid() = owner_user_id`로 소유자만 자신의 샵에 접근하도록 제한한다.
- 아직 로그인 화면이 없으므로 앱은 `supabase.auth.signInAnonymously()`로 세션을 만들어 `owner_user_id`를 채운다. **Supabase 대시보드 > Authentication > Providers에서 Anonymous Sign-ins를 켜야 동작한다.**

## 0002_create_reservations.sql
- `reservations` 테이블 생성 (예약 캘린더 기능). `shop_id`로 `shops`를 참조해 멀티테넌시 원칙을 따른다.
- RLS는 `shops.owner_user_id = auth.uid()`인 샵의 예약만 select/insert/update 가능하도록 제한 (customer-facing 예약 신청 화면은 아직 없으므로 지금은 오너만 CRUD 가능).
- `status`는 `pending`(대기) → `confirmed`(확정) / `cancelled`(취소)로 전이한다.

## 0003_create_notification_queue.sql
- `notification_queue` 테이블 + 트리거 생성. product-spec.md의 "비동기 알림 큐" 원칙에 따라, 예약이 생성되거나 `status`가 바뀔 때 앱 코드가 알림을 직접 보내지 않고 DB 트리거(`enqueue_reservation_notification`)가 큐에 행을 적재만 한다.
- 실제 SMS/푸시 발송 워커(큐를 폴링해 처리)는 아직 없다. 다음 알림 관련 작업에서 Edge Function/cron으로 구현 예정.
