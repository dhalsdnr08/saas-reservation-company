-- 직원 관리 (백로그 5번): 직원 초대/계정 생성, 예약 담당 직원 배정, 팀 캘린더 공유 RLS.
-- product-spec.md 원칙 유지:
--   1) shop_id 기반 멀티테넌시 -> staff.shop_id, reservations.staff_id 모두 shop_id로 귀속.
--   2) 비동기 알림 큐 -> 이 마이그레이션은 알림 큐를 건드리지 않는다 (기존 0002 트리거 그대로).
--   3) 개인정보 수집 화면엔 동의 체크박스 -> 초대를 발송(입력)하는 오너는 직원 본인이 아니므로 동의 주체가 아니다
--      (0002의 "운영자 대리입력" 원칙과 동일). 대신 초대를 수락하는 시점(직원 본인이 화면 앞에 있음)에 동의를 받는다.
--      staff.consented_at 컬럼과 앱의 accept_staff_invite 흐름이 이를 기록한다.
--
-- 참고(범위 밖): product-spec.md는 "매출/정산 데이터 오너 전용 차단 RLS"도 이 백로그 항목에 포함하지만,
-- 매출/정산 테이블 자체가 아직 없다(백로그 8번 결제 연동에서 다룰 예정). 지금 만들면 가상의 스키마를 추측해
-- 만드는 셈이라 원칙(설계 먼저, 필요 없는 추상화 금지)에 어긋나 이번 범위에서 제외한다.
-- 대신 아래 is_shop_owner()를 재사용하면 향후 매출 테이블에도 동일한 방식으로 오너 전용 RLS를 바로 적용할 수 있다.

-- ── 헬퍼 함수 ────────────────────────────────────────────────────────────────
-- security definer: RLS 정책 안에서 shops/staff를 다시 조회할 때 호출자의 RLS로 인한
-- 순환/권한 누락 없이 boolean만 안전하게 반환하기 위함 (0002의 enqueue 트리거와 동일한 패턴).

create or replace function public.is_shop_owner(p_shop_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.shops
    where shops.id = p_shop_id
      and shops.owner_user_id = auth.uid()
  );
$$;

create or replace function public.is_shop_staff_member(p_shop_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.staff
    where staff.shop_id = p_shop_id
      and staff.user_id = auth.uid()
      and staff.status = 'active'
  );
$$;

create or replace function public.current_staff_id(p_shop_id uuid)
returns uuid
language sql
security definer
set search_path = public
stable
as $$
  select staff.id from public.staff
  where staff.shop_id = p_shop_id
    and staff.user_id = auth.uid()
    and staff.status = 'active'
  limit 1;
$$;

-- ── staff 테이블 ─────────────────────────────────────────────────────────────
create table if not exists public.staff (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  user_id uuid references auth.users (id) on delete set null,
  name text not null,
  phone text,
  invite_code uuid not null default gen_random_uuid(),
  status text not null default 'invited' check (status in ('invited', 'active', 'revoked')),
  consented_at timestamptz,
  invited_at timestamptz not null default now(),
  accepted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (invite_code)
);

create index if not exists staff_shop_id_idx on public.staff (shop_id);
create index if not exists staff_user_id_idx on public.staff (user_id);

alter table public.staff enable row level security;

-- 오너: 자신의 샵 직원 전체 조회/초대(생성)/수정(개명, 연락처 수정, revoke 등).
create policy "staff_owner_select" on public.staff
  for select
  using (public.is_shop_owner(shop_id));

create policy "staff_owner_insert" on public.staff
  for insert
  with check (public.is_shop_owner(shop_id));

create policy "staff_owner_update" on public.staff
  for update
  using (public.is_shop_owner(shop_id))
  with check (public.is_shop_owner(shop_id));

-- 본인: 자신의 직원 레코드는 조회 가능 (역할 판별용).
create policy "staff_select_self" on public.staff
  for select
  using (user_id = auth.uid());

-- 팀 공유: 같은 샵의 활성 직원끼리는 서로의 이름을 볼 수 있어야 팀 캘린더에서 담당자를 식별할 수 있다.
create policy "staff_select_team_members" on public.staff
  for select
  using (public.is_shop_staff_member(shop_id));

drop trigger if exists staff_set_updated_at on public.staff;

create trigger staff_set_updated_at
  before update on public.staff
  for each row
  execute function public.set_updated_at();

-- 초대 수락: 초대 코드를 아는 사람만 실행 가능한 security definer 함수.
-- staff 테이블에 "누구나 invite_code로 조회 가능한" select 정책을 열어두는 대신,
-- RLS를 우회하는 함수 하나로 좁혀서 초대 코드를 모르는 사람이 pending 초대 목록을 열람하지 못하게 한다.
create or replace function public.accept_staff_invite(p_invite_code uuid)
returns table (staff_id uuid, shop_id uuid, shop_name text, staff_name text)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_staff_id uuid;
begin
  if auth.uid() is null then
    raise exception 'AUTH_REQUIRED';
  end if;

  select staff.id into v_staff_id
  from public.staff
  where staff.invite_code = p_invite_code
    and staff.status = 'invited'
    and staff.user_id is null
  for update;

  if v_staff_id is null then
    raise exception 'INVITE_NOT_FOUND';
  end if;

  update public.staff
  set user_id = auth.uid(),
      status = 'active',
      accepted_at = now(),
      consented_at = now()
  where staff.id = v_staff_id;

  return query
  select s.id, s.shop_id, sh.name, s.name
  from public.staff s
  join public.shops sh on sh.id = s.shop_id
  where s.id = v_staff_id;
end;
$$;

grant execute on function public.accept_staff_invite(uuid) to anon, authenticated;

-- ── shops: 팀 멤버(활성 직원)도 자신이 속한 샵 정보를 조회할 수 있어야 한다 ───────────
create policy "shops_select_staff_member" on public.shops
  for select
  using (public.is_shop_staff_member(id));

-- ── reservations: staff_id 배정 + 팀 캘린더 공유 + 본인 담당 건만 생성/수정 ──────────
alter table public.reservations
  add column if not exists staff_id uuid references public.staff (id) on delete set null;

create index if not exists reservations_staff_id_idx on public.reservations (staff_id);

-- select: 기존 오너 전용 정책(0002)에 추가로, 활성 직원은 같은 샵의 예약을 전부 조회할 수 있다
-- (팀 전체 스케줄 공유 — 담당자가 달라도 시간 충돌/대타 조율을 위해 서로의 예약을 봐야 한다).
create policy "reservations_select_team_shared" on public.reservations
  for select
  using (public.is_shop_staff_member(shop_id));

-- insert: 직원은 본인이 담당자로 배정된 예약만 생성 가능 (오너는 0002 정책으로 이미 전체 가능).
create policy "reservations_insert_staff_own" on public.reservations
  for insert
  with check (
    public.is_shop_staff_member(shop_id)
    and staff_id = public.current_staff_id(shop_id)
  );

-- update: 직원은 본인 담당 예약만 수정 가능하며, 담당자를 다른 직원으로 바꿔치기할 수 없다
-- (with check도 동일 조건이라 staff_id가 여전히 본인 것이어야 함 — 남의 예약을 가로챌 수 없다).
create policy "reservations_update_staff_own" on public.reservations
  for update
  using (
    public.is_shop_staff_member(shop_id)
    and staff_id = public.current_staff_id(shop_id)
  )
  with check (
    public.is_shop_staff_member(shop_id)
    and staff_id = public.current_staff_id(shop_id)
  );

-- ── 겹침 방지 제약 재설계 ────────────────────────────────────────────────────
-- 0003의 reservations_no_overlap은 shop_id 단위로만 겹침을 막았다. 직원이 여러 명이면
-- 같은 샵에서 서로 다른 직원이 동시간대에 각자 다른 고객을 응대하는 것은 정상이므로,
-- staff_id가 있는 예약은 "그 직원" 기준으로, staff_id가 없는(담당자 미배정) 예약은
-- 기존처럼 "샵 전체" 기준으로 겹침을 막도록 제약을 둘로 나눈다.
alter table public.reservations
  drop constraint if exists reservations_no_overlap;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'reservations_no_overlap_staff'
  ) then
    alter table public.reservations
      add constraint reservations_no_overlap_staff
      exclude using gist (
        staff_id with =,
        tstzrange(start_at, end_at) with &&
      )
      where (status <> 'cancelled' and staff_id is not null);
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'reservations_no_overlap_unassigned'
  ) then
    alter table public.reservations
      add constraint reservations_no_overlap_unassigned
      exclude using gist (
        shop_id with =,
        tstzrange(start_at, end_at) with &&
      )
      where (status <> 'cancelled' and staff_id is null);
  end if;
end $$;
