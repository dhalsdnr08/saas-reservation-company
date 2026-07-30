-- 알림 큐 (백로그 6번): 실제로 큐를 읽어 알림을 발송하는 소비자(consumer) 로직.
-- product-spec.md 원칙 유지:
--   1) shop_id 기반 멀티테넌시 -> 아래 두 RPC 모두 p_shop_id 기준으로 소유자/직원 권한을 확인한다.
--   2) 비동기 알림 큐 -> 0002 트리거가 예약 생성/확정/변경/취소 시점에 큐 적재까지만 담당하는 원칙은 그대로 두고,
--      이 마이그레이션은 "큐를 나중에 읽어 실제로 발송하는" 절반(소비자 쪽)을 추가한다. 클라이언트는 여전히
--      notification_queue에 직접 insert/update할 수 없고, 아래 두 security definer 함수를 통해서만 상태를 바꿀 수 있다
--      (동기 발송으로 우회할 방법을 원천 차단하는 0002의 설계를 그대로 유지).
--
-- 채널 선택(개발 판단): 실제 SMS/이메일 발송은 이 개발 샌드박스에 관련 프로바이더 키가 없어 검증 불가능하므로,
-- 1차 채널은 "인앱 알림함"으로 정한다 — 앱이 주기적으로(포그라운드 폴링) 큐를 소비해 로컬 알림 목록에 표시한다.
-- 실제 SMS/이메일/푸시 연동은 이 claim/complete RPC 계약을 그대로 두고 소비자 쪽(에지 함수 등)만 교체하면 되도록
-- 설계했다 — 향후 채널 확장 시 이 마이그레이션을 다시 건드릴 필요가 없다.
--
-- 알려진 한계(범위 밖, 향후 개선 여지): claim은 "같은 샵의 큐를 처음 잡는 사람이 가져간다" 방식의 단일 소비이다.
-- 오너/직원이 팀 캘린더를 공유하는 것과 같은 원칙으로 "팀 공용 알림 피드"로 설계했지만, 개인별로 반드시 각자
-- 알림을 받아야 한다면(예: 오너 앱이 열려 있어 오너가 먼저 가져가면 직원은 그 알림을 다시 못 봄) 수신자별 상태를
-- 별도 테이블(예: notification_queue_receipts)로 분리해야 한다 — 지금은 필요 없는 추상화라 판단해 제외한다.

-- ── 상태 확장: pending -> processing -> sent/failed(재시도 소진) ────────────────
alter table public.notification_queue
  add column if not exists attempt_count integer not null default 0,
  add column if not exists last_error text,
  add column if not exists claimed_at timestamptz,
  add column if not exists next_attempt_at timestamptz not null default now();

alter table public.notification_queue
  drop constraint if exists notification_queue_status_check;

alter table public.notification_queue
  add constraint notification_queue_status_check
  check (status in ('pending', 'processing', 'sent', 'failed'));

create index if not exists notification_queue_shop_claim_idx
  on public.notification_queue (shop_id, status, next_attempt_at);

-- ── 트리거 payload 보강: 소비자가 사람이 읽을 수 있는 알림 문구를 만들려면 고객명/서비스명이 필요하다 ──
-- (기존 0002 트리거는 start_at/end_at만 담았다. 함수만 create or replace하면 되고 트리거 자체는 그대로 재사용된다.)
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
      'end_at', new.end_at,
      'service_name', new.service_name,
      'customer_name', new.customer_name,
      'staff_id', new.staff_id
    ));
  elsif (tg_op = 'UPDATE') then
    if (new.status = 'confirmed' and old.status is distinct from 'confirmed') then
      insert into public.notification_queue (shop_id, reservation_id, event_type, payload)
      values (new.shop_id, new.id, 'reservation_confirmed', jsonb_build_object(
        'start_at', new.start_at,
        'end_at', new.end_at,
        'service_name', new.service_name,
        'customer_name', new.customer_name,
        'staff_id', new.staff_id
      ));
    elsif (new.status = 'cancelled' and old.status is distinct from 'cancelled') then
      insert into public.notification_queue (shop_id, reservation_id, event_type, payload)
      values (new.shop_id, new.id, 'reservation_cancelled', jsonb_build_object(
        'start_at', new.start_at,
        'end_at', new.end_at,
        'service_name', new.service_name,
        'customer_name', new.customer_name,
        'staff_id', new.staff_id
      ));
    elsif (new.start_at is distinct from old.start_at or new.end_at is distinct from old.end_at) then
      insert into public.notification_queue (shop_id, reservation_id, event_type, payload)
      values (new.shop_id, new.id, 'reservation_changed', jsonb_build_object(
        'start_at', new.start_at,
        'end_at', new.end_at,
        'previous_start_at', old.start_at,
        'previous_end_at', old.end_at,
        'service_name', new.service_name,
        'customer_name', new.customer_name,
        'staff_id', new.staff_id
      ));
    end if;
  end if;
  return new;
end;
$$ language plpgsql;

-- ── 소비자 RPC 1: 배치 클레임 ────────────────────────────────────────────────
-- pending(재시도 대기 포함)이거나, processing 상태로 5분 넘게 방치된(클라이언트가 죽은 등) 행을 함께 집어와
-- 같은 트랜잭션에서 processing으로 표시한다. `for update skip locked`로 동시에 여러 클라이언트가 폴링해도
-- 같은 행을 중복으로 가져가지 않는다(중복 발송 방지).
create or replace function public.claim_notification_batch(p_shop_id uuid, p_limit int default 20)
returns setof public.notification_queue
language plpgsql
security definer
set search_path = public
as $$
begin
  if not (public.is_shop_owner(p_shop_id) or public.is_shop_staff_member(p_shop_id)) then
    raise exception 'FORBIDDEN';
  end if;

  return query
  with claimable as (
    select nq.id
    from public.notification_queue nq
    where nq.shop_id = p_shop_id
      and (
        (nq.status = 'pending' and nq.next_attempt_at <= now())
        or (nq.status = 'processing' and nq.claimed_at < now() - interval '5 minutes')
      )
    order by nq.created_at
    limit greatest(p_limit, 0)
    for update skip locked
  )
  update public.notification_queue nq
  set status = 'processing',
      claimed_at = now(),
      attempt_count = nq.attempt_count + 1
  from claimable
  where nq.id = claimable.id
  returning nq.*;
end;
$$;

grant execute on function public.claim_notification_batch(uuid, int) to authenticated;

-- ── 소비자 RPC 2: 처리 결과 기록(성공/실패/재시도) ───────────────────────────
-- 성공: sent로 종결. 실패: 최대 5회까지는 지수 백오프(1,2,4,8,16,32분)로 next_attempt_at을 미뤄 pending으로
-- 되돌려 재시도되게 하고, 5회를 넘기면 failed로 종결해 큐가 무한정 재시도되며 쌓이지 않도록 한다.
create or replace function public.complete_notification(p_id uuid, p_success boolean, p_error text default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_shop_id uuid;
  v_attempt_count int;
  v_max_attempts constant int := 5;
begin
  select shop_id, attempt_count into v_shop_id, v_attempt_count
  from public.notification_queue
  where id = p_id
  for update;

  if v_shop_id is null then
    raise exception 'NOTIFICATION_NOT_FOUND';
  end if;

  if not (public.is_shop_owner(v_shop_id) or public.is_shop_staff_member(v_shop_id)) then
    raise exception 'FORBIDDEN';
  end if;

  if p_success then
    update public.notification_queue
    set status = 'sent', processed_at = now(), last_error = null
    where id = p_id;
  elsif v_attempt_count >= v_max_attempts then
    update public.notification_queue
    set status = 'failed', processed_at = now(), last_error = p_error
    where id = p_id;
  else
    update public.notification_queue
    set status = 'pending',
        last_error = p_error,
        next_attempt_at = now() + (power(2, least(v_attempt_count, 6)) * interval '1 minute')
    where id = p_id;
  end if;
end;
$$;

grant execute on function public.complete_notification(uuid, boolean, text) to authenticated;
