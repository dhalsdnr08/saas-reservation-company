-- 샵 등록/온보딩: shops 테이블
-- shops.id 가 이후 모든 테이블의 shop_id 멀티테넌시 기준 컬럼이 된다 (docs/product-spec.md 핵심 설계 원칙).

create extension if not exists "pgcrypto";

create table if not exists public.shops (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  category text not null,
  phone text,
  address text,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists shops_owner_id_idx on public.shops(owner_id);

-- updated_at 자동 갱신
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists shops_set_updated_at on public.shops;
create trigger shops_set_updated_at
  before update on public.shops
  for each row
  execute function public.set_updated_at();

-- RLS: 샵 오너 본인 데이터만 접근 가능 (shop_id 기반 멀티테넌시의 최소 단위)
alter table public.shops enable row level security;

create policy "owners can view their own shops"
  on public.shops for select
  using (auth.uid() = owner_id);

create policy "owners can insert their own shops"
  on public.shops for insert
  with check (auth.uid() = owner_id);

create policy "owners can update their own shops"
  on public.shops for update
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

create policy "owners can delete their own shops"
  on public.shops for delete
  using (auth.uid() = owner_id);
