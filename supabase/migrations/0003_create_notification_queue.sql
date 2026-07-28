-- 알림 큐: 예약 확정/변경 알림을 동기 처리하지 않고 큐에 적재만 한다.
-- product-spec.md 원칙: 예약 확정/변경 알림은 비동기 큐 기반으로 처리한다 (타협 불가 원칙).
-- 실제 SMS/푸시 발송은 이 큐를 폴링하는 별도 워커(Supabase Edge Function + cron 등)가
-- 추후 구현할 몫이며, 이 마이그레이션은 "큐 적재까지"만 책임진다. 앱 코드는 절대
-- 예약 생성/변경 시점에 알림을 직접(동기적으로) 보내면 안 된다.

create table if not exists public.notification_queue (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  reservation_id uuid not null references public.reservations (id) on delete cascade,
  event_type text not null check (event_type in ('reservation_created', 'reservation_confirmed', 'reservation_cancelled')),
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'pending' check (status in ('pending', 'sent', 'failed')),
  created_at timestamptz not null default now(),
  processed_at timestamptz
);

create index if not exists notification_queue_status_idx on public.notification_queue (status, created_at);
create index if not exists notification_queue_shop_id_idx on public.notification_queue (shop_id);

alter table public.notification_queue enable row level security;

create policy "notification_queue_select_own_shop" on public.notification_queue
  for select
  using (
    exists (
      select 1 from public.shops
      where shops.id = notification_queue.shop_id
        and shops.owner_user_id = auth.uid()
    )
  );

-- 큐 적재는 앱 코드가 아니라 DB 트리거가 담당한다: 예약을 insert/update하는 것은
-- 여전히 샵 오너 세션(anon key)이지만, 알림 큐 적재 자체는 SECURITY DEFINER로 실행해
-- 오너 세션에 notification_queue insert 권한을 별도로 열어줄 필요가 없게 한다.
create or replace function public.enqueue_reservation_notification()
returns trigger as $$
begin
  if tg_op = 'INSERT' then
    insert into public.notification_queue (shop_id, reservation_id, event_type, payload)
    values (
      new.shop_id,
      new.id,
      'reservation_created',
      jsonb_build_object('status', new.status, 'start_at', new.start_at, 'customer_name', new.customer_name)
    );
  elsif tg_op = 'UPDATE' and new.status is distinct from old.status then
    insert into public.notification_queue (shop_id, reservation_id, event_type, payload)
    values (
      new.shop_id,
      new.id,
      case new.status
        when 'confirmed' then 'reservation_confirmed'
        when 'cancelled' then 'reservation_cancelled'
        else 'reservation_created'
      end,
      jsonb_build_object('status', new.status, 'start_at', new.start_at, 'customer_name', new.customer_name)
    );
  end if;
  return new;
end;
$$ language plpgsql security definer set search_path = public;

drop trigger if exists reservations_enqueue_notification on public.reservations;

create trigger reservations_enqueue_notification
  after insert or update on public.reservations
  for each row
  execute function public.enqueue_reservation_notification();
