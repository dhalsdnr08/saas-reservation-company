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
