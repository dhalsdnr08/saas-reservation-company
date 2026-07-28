-- 예약 캘린더: reservations 테이블
-- product-spec.md 원칙: 모든 도메인 테이블은 shop_id(=shops.id)로 데이터를 분리하는 멀티테넌시를 따른다.

create table if not exists public.reservations (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  customer_name text not null,
  customer_phone text,
  start_at timestamptz not null,
  end_at timestamptz not null,
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'cancelled')),
  memo text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint reservations_time_range_check check (end_at > start_at)
);

create index if not exists reservations_shop_id_idx on public.reservations (shop_id);
create index if not exists reservations_shop_id_start_at_idx on public.reservations (shop_id, start_at);

alter table public.reservations enable row level security;

-- shops와 동일하게, 이 예약이 속한 샵의 owner만 접근 가능 (auth.uid() = shops.owner_user_id)
create policy "reservations_select_own_shop" on public.reservations
  for select
  using (
    exists (
      select 1 from public.shops
      where shops.id = reservations.shop_id
        and shops.owner_user_id = auth.uid()
    )
  );

create policy "reservations_insert_own_shop" on public.reservations
  for insert
  with check (
    exists (
      select 1 from public.shops
      where shops.id = reservations.shop_id
        and shops.owner_user_id = auth.uid()
    )
  );

create policy "reservations_update_own_shop" on public.reservations
  for update
  using (
    exists (
      select 1 from public.shops
      where shops.id = reservations.shop_id
        and shops.owner_user_id = auth.uid()
    )
  );

drop trigger if exists reservations_set_updated_at on public.reservations;

create trigger reservations_set_updated_at
  before update on public.reservations
  for each row
  execute function public.set_updated_at();
