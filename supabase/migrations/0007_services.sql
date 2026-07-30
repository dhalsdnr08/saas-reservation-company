-- 서비스/상품 등록 (백로그 7번): shop별 services 테이블(name, price, duration_minutes).
-- 예약 캘린더/고객 예약 화면의 서비스명 자유텍스트 입력을 이 목록에서 선택하는 방식으로 대체하기 위한 선행 스키마.
-- product-spec.md 원칙 유지:
--   1) shop_id 기반 멀티테넌시 -> services.shop_id
--   2) 비동기 알림 큐 -> 이 마이그레이션은 알림 큐를 건드리지 않는다.
--   3) 개인정보 수집 화면엔 동의 체크박스 -> services는 상품 정보(이름/가격/소요시간)만 다루고
--      개인정보를 수집하지 않으므로 해당 원칙은 이 기능 범위 밖이다.

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  name text not null,
  price integer not null check (price >= 0),
  duration_minutes integer not null check (duration_minutes > 0),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists services_shop_id_idx on public.services (shop_id);

alter table public.services enable row level security;

-- 조회는 팀 공유(오너 + 활성 직원): 예약 등록 화면에서 담당자와 무관하게 누구나 서비스 목록에서 골라야 한다
-- (0005의 is_shop_owner/is_shop_staff_member 헬퍼 재사용).
create policy "services_select_team" on public.services
  for select
  using (public.is_shop_owner(shop_id) or public.is_shop_staff_member(shop_id));

-- 등록/수정(가격 포함)은 오너 전용. product-spec.md 역할표상 가격 결정은 매출과 직결된 오너 권한이며,
-- 직원이 임의로 가격/소요시간을 바꿀 수 없어야 한다.
create policy "services_owner_insert" on public.services
  for insert
  with check (public.is_shop_owner(shop_id));

create policy "services_owner_update" on public.services
  for update
  using (public.is_shop_owner(shop_id))
  with check (public.is_shop_owner(shop_id));

drop trigger if exists services_set_updated_at on public.services;

create trigger services_set_updated_at
  before update on public.services
  for each row
  execute function public.set_updated_at();

-- RLS만으로는 부족하다 (PostgREST는 GRANT가 없으면 RLS 평가 전에 permission denied를 반환한다).
-- 0001/0002/0005가 이 GRANT를 빠뜨렸던 것을 이번에 실제 프로젝트에서 anon 키로 확인했다
-- (0008_authenticated_grants.sql 참고). 같은 실수를 반복하지 않도록 여기서는 처음부터 명시한다.
grant select, insert, update on public.services to authenticated;

-- 고객용 예약 신청 화면(비로그인, anon 역할)에서도 활성 서비스 목록을 골라야 하므로
-- 0003의 shop_public_profiles/public_reservation_slots와 동일한 패턴으로 공개 뷰를 추가한다.
-- 가격/소요시간은 예약 전에 고객에게 보여줘야 하는 정보라 뷰에 포함한다.
create or replace view public.public_shop_services as
select id, shop_id, name, price, duration_minutes
from public.services
where active;

grant select on public.public_shop_services to anon, authenticated;
