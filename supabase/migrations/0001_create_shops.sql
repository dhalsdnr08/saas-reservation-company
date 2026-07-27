-- 샵 등록/온보딩: shops 테이블
-- product-spec.md 원칙: 모든 도메인 테이블은 shop_id(=shops.id)로 데이터를 분리하는 멀티테넌시를 따른다.
-- 향후 만들 예약/리뷰/알림큐 등 테이블은 모두 shop_id uuid references public.shops(id) 컬럼을 가져야 한다.

create extension if not exists "pgcrypto";

create table if not exists public.shops (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  category text not null check (category in ('golf_lesson', 'skin_care', 'eyebrow_studio', 'etc')),
  phone text,
  address text,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists shops_owner_user_id_idx on public.shops (owner_user_id);

alter table public.shops enable row level security;

create policy "shops_select_own" on public.shops
  for select
  using (auth.uid() = owner_user_id);

create policy "shops_insert_own" on public.shops
  for insert
  with check (auth.uid() = owner_user_id);

create policy "shops_update_own" on public.shops
  for update
  using (auth.uid() = owner_user_id);

create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists shops_set_updated_at on public.shops;

create trigger shops_set_updated_at
  before update on public.shops
  for each row
  execute function public.set_updated_at();
