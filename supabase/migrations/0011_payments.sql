-- 결제 및 구독 상태 (백로그 12번), docs/prd/10-13-remaining-features.md 3절 수용 기준 4가지 대응.
-- product-spec.md 원칙 유지:
--   1) shop_id 기반 멀티테넌시 -> payments.shop_id, shop_subscriptions.shop_id 모두 shop_id로 귀속.
--   2) 비동기 알림 큐 -> 결제 확정(paid) 시 reservations.status를 'confirmed'로 바꾸는 것만으로
--      기존 0002 트리거(enqueue_reservation_notification)가 그대로 'reservation_confirmed' 이벤트를
--      큐에 적재한다 — 결제 전용 신규 알림 이벤트를 따로 만들 필요가 없다.
--   3) 개인정보 수집 화면엔 동의 체크박스 -> 이 마이그레이션은 카드 정보 등 신규 개인정보를 수집하지 않는다
--      (카드 데이터는 PG사가 직접 처리하고 이 프로젝트 DB에는 결제 식별자/금액/상태만 남는다). 신규 동의
--      문구는 필요 없다고 판단했으나, 환불 정책/PG 약관 관점의 법무 검토는 별도로 요청한다
--      (inbox/legal-request-2026-08-05.md).
--
-- **핵심 설계: "클라이언트 단독 처리 금지, 웹훅 서버 검증 필수" (topic/feature.md 오늘 지시사항 원칙)**
--   - 결제 성공/실패/환불 상태를 바꾸는 process_payment_webhook()은 anon/authenticated 어느 쪽에도
--     grant execute를 주지 않는다 — Supabase는 service_role 키로 호출하는 요청에는 명시적 grant 없이도
--     함수 실행 권한이 있으므로(REST/RPC 엔드포인트 기준), 이 함수는 사실상 "PG 웹훅을 받는 서버 측
--     Edge Function(supabase/functions/pg-webhook, service role 키 보유)만 호출 가능"하다.
--     앱(anon/authenticated)은 이 함수를 절대 직접 호출할 수 없으므로 클라이언트가 "결제 성공"을
--     자칭할 방법이 없다.
--   - 클라이언트가 할 수 있는 일은 딱 두 가지뿐이다: (a) create_payment_intent로 결제 시도를 시작
--     (금액은 services 테이블에서 서버가 직접 조회 — 클라이언트가 보낸 금액을 신뢰하지 않는다),
--     (b) get_payment_status로 현재 상태를 읽기(폴링). 상태를 "쓰는" 경로는 웹훅 하나뿐이다.

-- ── reservations: 결제 금액을 서버가 계산할 수 있도록 services 참조 컬럼 추가 ──────────
-- service_name/duration은 기존처럼 예약 시점 스냅샷(자유 텍스트)으로 남기고, 이 컬럼은 결제 금액을
-- "지금 이 순간의 services.price"로 조회하기 위한 참조 용도로만 쓴다(staff_id와 동일한 on delete set null
-- 패턴 — 서비스가 나중에 삭제/변경돼도 과거 예약 스냅샷 텍스트는 그대로 유지됨).
alter table public.reservations
  add column if not exists service_id uuid references public.services (id) on delete set null;

create index if not exists reservations_service_id_idx on public.reservations (service_id);

-- ── payments 테이블 ──────────────────────────────────────────────────────────
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  reservation_id uuid not null unique references public.reservations (id) on delete cascade,
  amount integer not null check (amount >= 0),
  currency text not null default 'KRW',
  status text not null default 'pending' check (
    status in ('pending', 'paid', 'failed', 'cancelled', 'refund_requested', 'refunded')
  ),
  pg_provider text not null default 'mock_pg',
  pg_order_id text not null unique,
  pg_transaction_id text,
  failed_reason text,
  paid_at timestamptz,
  refund_requested_at timestamptz,
  refunded_at timestamptz,
  refund_amount integer,
  webhook_event_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists payments_shop_id_idx on public.payments (shop_id);
create index if not exists payments_pg_order_id_idx on public.payments (pg_order_id);

alter table public.payments enable row level security;

-- 매출/정산 데이터는 오너 전용으로 완전히 차단한다(product-spec.md 역할표, PRD AC4).
-- staff용 select 정책은 의도적으로 만들지 않는다 — is_shop_staff_member()를 재사용하는 다른 테이블(reviews,
-- services 등)과 달리, 직원 role은 이 테이블에 대해 어떤 정책도 매칭되지 않아 행 자체가 전혀 보이지 않는다.
create policy "payments_select_owner" on public.payments
  for select
  using (public.is_shop_owner(shop_id));

-- insert/update 정책을 의도적으로 하나도 두지 않는다 — 오너를 포함해 그 누구도 클라이언트에서 직접
-- payments 행을 쓸 수 없다. 모든 상태 변화는 아래 security definer 함수(RPC) 경로로만 일어난다.

grant select on public.payments to authenticated;

drop trigger if exists payments_set_updated_at on public.payments;

create trigger payments_set_updated_at
  before update on public.payments
  for each row
  execute function public.set_updated_at();

-- ── 결제 시작: 금액은 반드시 서버(services.price)에서 조회한다 ─────────────────────
-- 고객이 임의로 금액을 보낼 수 없도록 p_amount 같은 파라미터를 받지 않는다(PRD 3.1 "클라이언트에서
-- 임의 변경할 수 없다"). reservation_id는 UUID라 추측이 사실상 불가능하고, 고객 본인 예약 신청 흐름에서
-- 만든 예약의 id를 클라이언트가 이미 들고 있는 것을 전제로 한다(review_token/invite_code와 동일한
-- "추측 불가능한 값 = 접근 권한" 패턴).
create or replace function public.create_payment_intent(p_reservation_id uuid)
returns table (payment_id uuid, pg_order_id text, amount integer, currency text, shop_name text)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_shop_id uuid;
  v_amount integer;
  v_existing_id uuid;
  v_existing_status text;
  v_order_id text;
begin
  select r.shop_id, s.price into v_shop_id, v_amount
  from public.reservations r
  left join public.services s on s.id = r.service_id
  where r.id = p_reservation_id;

  if v_shop_id is null then
    raise exception 'RESERVATION_NOT_FOUND';
  end if;
  if v_amount is null then
    raise exception 'SERVICE_PRICE_UNAVAILABLE';
  end if;

  select p.id, p.status into v_existing_id, v_existing_status
  from public.payments p
  where p.reservation_id = p_reservation_id
  for update;

  if v_existing_id is not null and v_existing_status = 'paid' then
    raise exception 'ALREADY_PAID';
  end if;

  v_order_id := 'ORD-' || replace(gen_random_uuid()::text, '-', '');

  if v_existing_id is not null then
    -- 이전 시도(pending/failed/cancelled)가 있으면 재시도로 취급해 같은 결제 행을 초기화한다
    -- (payments.reservation_id가 unique라 예약 1건당 결제 행은 항상 1개만 존재).
    update public.payments
    set status = 'pending',
        amount = v_amount,
        pg_order_id = v_order_id,
        pg_transaction_id = null,
        failed_reason = null,
        webhook_event_id = null,
        updated_at = now()
    where id = v_existing_id;
  else
    insert into public.payments (shop_id, reservation_id, amount, pg_order_id)
    values (v_shop_id, p_reservation_id, v_amount, v_order_id)
    returning id into v_existing_id;
  end if;

  return query
  select v_existing_id, v_order_id, v_amount, 'KRW'::text, sh.name
  from public.shops sh
  where sh.id = v_shop_id;
end;
$$;

grant execute on function public.create_payment_intent(uuid) to anon, authenticated;

-- ── 결제 상태 조회(폴링): 클라이언트 콜백이 아니라 서버 상태를 신뢰한다(PRD 3.1.1) ──────
create or replace function public.get_payment_status(p_pg_order_id text)
returns table (
  status text,
  amount integer,
  currency text,
  shop_name text,
  failed_reason text,
  paid_at timestamptz
)
language sql
security definer
set search_path = public
stable
as $$
  select p.status, p.amount, p.currency, sh.name, p.failed_reason, p.paid_at
  from public.payments p
  join public.shops sh on sh.id = p.shop_id
  where p.pg_order_id = p_pg_order_id;
$$;

grant execute on function public.get_payment_status(text) to anon, authenticated;

-- ── 환불 요청(오너 전용): 실제 PG 환불 API 호출/승인은 이 샌드박스에 PG 연동 자체가 없어
-- process_payment_webhook의 'refunded' 이벤트로 확정된다(3.3.1 "결과 동기화"와 동일한 서버 확정 원칙 —
-- 오너가 요청 버튼을 누른다고 즉시 환불 처리되지 않는다). 알려진 한계는 supabase/README.md에 기록.
create or replace function public.request_refund(p_payment_id uuid)
returns table (payment_id uuid, status text, refund_requested_at timestamptz)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_shop_id uuid;
  v_status text;
begin
  select p.shop_id, p.status into v_shop_id, v_status
  from public.payments p
  where p.id = p_payment_id
  for update;

  if v_shop_id is null then
    raise exception 'PAYMENT_NOT_FOUND';
  end if;
  if not public.is_shop_owner(v_shop_id) then
    raise exception 'FORBIDDEN';
  end if;
  if v_status <> 'paid' then
    raise exception 'NOT_REFUNDABLE';
  end if;

  update public.payments
  set status = 'refund_requested',
      refund_requested_at = now(),
      updated_at = now()
  where id = p_payment_id;

  return query
  select p.id, p.status, p.refund_requested_at from public.payments p where p.id = p_payment_id;
end;
$$;

grant execute on function public.request_refund(uuid) to authenticated;

-- ── PG 웹훅 처리: service_role 전용(anon/authenticated에 grant하지 않음) ────────────
-- webhook_event_id로 동일 이벤트 중복 수신을 멱등 처리한다(PRD 3.2.1 "동일 웹훅이 중복 수신되어도
-- 결과가 1회만 반영"). paid -> reservations.status='confirmed', refunded -> 'cancelled'로 정합성을
-- 맞춘다(3.3.1 "관련 예약 상태도 정합성이 유지").
create or replace function public.process_payment_webhook(
  p_pg_order_id text,
  p_event_id text,
  p_status text,
  p_transaction_id text default null,
  p_failed_reason text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
  v_reservation_id uuid;
  v_prev_event_id text;
begin
  if p_status not in ('paid', 'failed', 'cancelled', 'refunded') then
    raise exception 'INVALID_STATUS';
  end if;

  select p.id, p.reservation_id, p.webhook_event_id
  into v_id, v_reservation_id, v_prev_event_id
  from public.payments p
  where p.pg_order_id = p_pg_order_id
  for update;

  if v_id is null then
    raise exception 'PAYMENT_NOT_FOUND';
  end if;

  if v_prev_event_id is not null and v_prev_event_id = p_event_id then
    -- 동일 웹훅 이벤트가 재전송된 경우(PG 표준 동작) 조용히 무시한다.
    return;
  end if;

  update public.payments
  set status = p_status,
      pg_transaction_id = coalesce(p_transaction_id, pg_transaction_id),
      failed_reason = p_failed_reason,
      webhook_event_id = p_event_id,
      paid_at = case when p_status = 'paid' then now() else paid_at end,
      refunded_at = case when p_status = 'refunded' then now() else refunded_at end,
      updated_at = now()
  where id = v_id;

  if p_status = 'paid' then
    update public.reservations set status = 'confirmed' where id = v_reservation_id and status <> 'confirmed';
  elsif p_status = 'refunded' then
    update public.reservations set status = 'cancelled' where id = v_reservation_id and status <> 'cancelled';
  end if;
end;
$$;

-- 의도적으로 grant execute 문이 없다: anon/authenticated는 이 함수를 호출할 수 없고,
-- service_role(supabase/functions/pg-webhook Edge Function)만 호출 가능하다.

-- ── 구독 상태 (백로그 12-2번): 샵 구독료는 웹 대시보드에서만 결제하고, 앱은 조회만 한다 ────
create table if not exists public.shop_subscriptions (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null unique references public.shops (id) on delete cascade,
  status text not null default 'trialing' check (status in ('trialing', 'active', 'past_due', 'expired')),
  current_period_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.shop_subscriptions enable row level security;

-- 오너 전용 조회. 직원/고객은 구독 상태에 접근할 수 없다(PRD 3.4 역할 제한).
create policy "shop_subscriptions_select_owner" on public.shop_subscriptions
  for select
  using (public.is_shop_owner(shop_id));

grant select on public.shop_subscriptions to authenticated;

drop trigger if exists shop_subscriptions_set_updated_at on public.shop_subscriptions;

create trigger shop_subscriptions_set_updated_at
  before update on public.shop_subscriptions
  for each row
  execute function public.set_updated_at();

-- 샵 생성 시 14일 체험 구독을 자동 부여한다(0009의 "샵 생성 시 기본 행 자동 생성" 트리거 패턴 재사용).
create or replace function public.provision_shop_subscription()
returns trigger
security definer
set search_path = public
as $$
begin
  insert into public.shop_subscriptions (shop_id, status, current_period_end)
  values (new.id, 'trialing', now() + interval '14 days')
  on conflict (shop_id) do nothing;
  return new;
end;
$$ language plpgsql;

drop trigger if exists shops_provision_subscription on public.shops;

create trigger shops_provision_subscription
  after insert on public.shops
  for each row
  execute function public.provision_shop_subscription();

-- 이미 존재하는 샵에도 체험 구독 행을 채워준다(0009가 sms_notification_settings에 했던 백필과 동일 패턴).
insert into public.shop_subscriptions (shop_id, status, current_period_end)
select id, 'trialing', now() + interval '14 days'
from public.shops
on conflict (shop_id) do nothing;

-- 구독 상태 갱신도 결제와 동일한 원칙(서버 웹훅 전용)을 적용한다. 실제 웹 결제/구독 백엔드(백로그 13번
-- 관리자 대시보드와 함께 다룰 예정, 이 앱의 범위 밖)가 생기면 그 서버가 service_role로 호출한다.
-- 지금은 호출하는 곳이 없어도(웹 대시보드 미구현) 스키마/권한 모델을 미리 맞춰두는 것이 목적이며,
-- 실제 채널 연동 전까지는 모든 샵이 provision 트리거가 부여한 'trialing' 상태로 고정된다.
create or replace function public.process_subscription_webhook(
  p_shop_id uuid,
  p_status text,
  p_current_period_end timestamptz default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_status not in ('trialing', 'active', 'past_due', 'expired') then
    raise exception 'INVALID_STATUS';
  end if;

  update public.shop_subscriptions
  set status = p_status,
      current_period_end = coalesce(p_current_period_end, current_period_end),
      updated_at = now()
  where shop_id = p_shop_id;
end;
$$;

-- 이 함수도 grant execute 문이 없다: service_role 전용(미래 웹 결제 백엔드).
