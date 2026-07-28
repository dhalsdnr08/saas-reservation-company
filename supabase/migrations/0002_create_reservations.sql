-- 예약 캘린더 (샵 운영자용): reservations 테이블 + 비동기 알림 큐
-- product-spec.md 원칙:
--   1) shop_id 기반 멀티테넌시 -> reservations.shop_id
--   2) 예약 확정/변경 알림은 동기 처리 금지, 큐 기반 처리 -> notification_queue 테이블 +
--      reservations 변경 시 트리거가 자동으로 큐에 적재 (앱 코드는 절대 알림을 직접 보내지 않는다)

create table if not exists public.reservations (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  customer_name text not null,
  customer_phone text,
  service_name text not null,
  start_at timestamptz not null,
  end_at timestamptz not null,
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'cancelled')),
  memo text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_at > start_at)
);

create index if not exists reservations_shop_id_start_at_idx
  on public.reservations (shop_id, start_at);

alter table public.reservations enable row level security;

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

-- 비동기 알림 큐: 실제 발송(SMS/푸시 등)은 별도 워커/함수가 이 테이블을 폴링해서 처리한다.
-- 이 마이그레이션은 큐 적재까지만 담당하며, 발송 연동은 백로그의 "알림 큐" 기능에서 구현한다.
create table if not exists public.notification_queue (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  reservation_id uuid not null references public.reservations (id) on delete cascade,
  event_type text not null check (
    event_type in ('reservation_created', 'reservation_confirmed', 'reservation_changed', 'reservation_cancelled')
  ),
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'pending' check (status in ('pending', 'sent', 'failed')),
  created_at timestamptz not null default now(),
  processed_at timestamptz
);

create index if not exists notification_queue_status_idx
  on public.notification_queue (status, created_at);

alter table public.notification_queue enable row level security;

-- 큐 조회는 자신의 샵 것만 허용(운영/디버깅용). 큐 적재는 아래 트리거 함수(security definer)만 수행하고,
-- 클라이언트는 직접 insert/update 할 수 없다 (알림 발송 로직을 앱이 우회해서 동기 처리하지 못하도록 원천 차단).
create policy "notification_queue_select_own_shop" on public.notification_queue
  for select
  using (
    exists (
      select 1 from public.shops
      where shops.id = notification_queue.shop_id
        and shops.owner_user_id = auth.uid()
    )
  );

create or replace function public.enqueue_reservation_notification()
returns trigger
security definer
set search_path = public
as $$
begin
  if (tg_op = 'INSERT') then
    insert into public.notification_queue (shop_id, reservation_id, event_type, payload)
    values (new.shop_id, new.id, 'reservation_created', jsonb_build_object(
      'status', new.status,
      'start_at', new.start_at,
      'end_at', new.end_at
    ));
  elsif (tg_op = 'UPDATE') then
    if (new.status = 'confirmed' and old.status is distinct from 'confirmed') then
      insert into public.notification_queue (shop_id, reservation_id, event_type, payload)
      values (new.shop_id, new.id, 'reservation_confirmed', jsonb_build_object(
        'start_at', new.start_at,
        'end_at', new.end_at
      ));
    elsif (new.status = 'cancelled' and old.status is distinct from 'cancelled') then
      insert into public.notification_queue (shop_id, reservation_id, event_type, payload)
      values (new.shop_id, new.id, 'reservation_cancelled', jsonb_build_object(
        'start_at', new.start_at,
        'end_at', new.end_at
      ));
    elsif (new.start_at is distinct from old.start_at or new.end_at is distinct from old.end_at) then
      insert into public.notification_queue (shop_id, reservation_id, event_type, payload)
      values (new.shop_id, new.id, 'reservation_changed', jsonb_build_object(
        'start_at', new.start_at,
        'end_at', new.end_at,
        'previous_start_at', old.start_at,
        'previous_end_at', old.end_at
      ));
    end if;
  end if;
  return new;
end;
$$ language plpgsql;

drop trigger if exists reservations_enqueue_notification on public.reservations;

create trigger reservations_enqueue_notification
  after insert or update on public.reservations
  for each row
  execute function public.enqueue_reservation_notification();
