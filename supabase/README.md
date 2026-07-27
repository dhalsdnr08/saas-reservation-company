# Supabase 마이그레이션

`migrations/`의 SQL 파일을 Supabase 프로젝트의 SQL Editor에 순서대로 붙여넣거나, Supabase CLI가 연결되어 있다면 `supabase db push`로 적용하세요.

## 0001_create_shops.sql
- `shops` 테이블 생성. `shops.id`가 이 프로젝트의 shop_id 멀티테넌시 기준 컬럼이며, 앞으로 만들 모든 도메인 테이블(예약, 리뷰 등)은 `shop_id uuid references public.shops(id)` 컬럼을 가져야 한다.
- `owner_user_id`는 `auth.users(id)`를 참조하며 RLS 정책이 `auth.uid() = owner_user_id`로 소유자만 자신의 샵에 접근하도록 제한한다.
- 아직 로그인 화면이 없으므로 앱은 `supabase.auth.signInAnonymously()`로 세션을 만들어 `owner_user_id`를 채운다. **Supabase 대시보드 > Authentication > Providers에서 Anonymous Sign-ins를 켜야 동작한다.**
