-- 문자 자동발송 설정 및 발송 (백로그 10번, docs/prd/10-13-remaining-features.md 1절).
-- product-spec.md 원칙 유지:
--   1) shop_id 기반 멀티테넌시 -> sms_notification_settings.shop_id (샵당 1행), RLS로 오너만 접근.
--   2) 비동기 알림 큐 -> 이 마이그레이션은 큐에 "적재"까지만 하고 실제 채널 발송은 0006과 동일하게
--      인앱 알림함 소비자가 담당한다(채널 확장은 claim/complete 계약을 바꾸지 않고 소비자만 교체).
--   3) 개인정보 입력 화면 동의 체크 -> 발신자 전화번호를 입력하면 동의 시각이 없이는 저장 자체가
--      DB 체크 제약으로 거부된다(클라이언트 검증에만 의존하지 않음).
--
-- 설계 판단:
--   - 리마인드(3일전/1일전/당일)와 예약 상태(확정/변경/취소) 문구를 같은 테이블의 컬럼으로 둔다.
--     둘 다 "샵당 1세트"이고 저장 단위가 항상 같이 바뀌므로(화면 하단 "저장" 버튼 하나로 전체 저장,
--     outbox/design-ia-navigation-2026-07-31.md 6절) 테이블을 나누면 트랜잭션만 늘어난다.
--   - 샵 생성 시 기본 문구가 채워진 행이 항상 존재해야(설계 문서 "기본값 제공" 요구) 트리거로 자동 생성한다.
--     기존 샵은 이 마이그레이션 하단에서 백필한다.

create table if not exists public.sms_notification_settings (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null unique references public.shops (id) on delete cascade,

  reminder_3d_enabled boolean not null default true,
  reminder_3d_template text not null default '[{샵이름}] {고객명}님, {예약시각}에 예약이 있어요. 확인 부탁드려요.',
  reminder_1d_enabled boolean not null default true,
  reminder_1d_template text not null default '[{샵이름}] {고객명}님, 내일 {예약시각}에 예약이 있어요. 확인 부탁드려요.',
  reminder_dayof_enabled boolean not null default true,
  reminder_dayof_template text not null default '[{샵이름}] {고객명}님, 오늘 {예약시각}에 예약이 있어요. 곧 뵐게요!',

  status_confirmed_enabled boolean not null default true,
  status_confirmed_template text not null default '[{샵이름}] {고객명}님, {서비스명} 예약이 {예약시각}로 확정됐어요.',
  status_changed_enabled boolean not null default true,
  status_changed_template text not null default '[{샵이름}] {고객명}님, 예약 일정이 {예약시각}로 변경됐어요.',
  status_cancelled_enabled boolean not null default true,
  status_cancelled_template text not null default '[{샵이름}] {고객명}님, {예약시각} 예약이 취소됐어요.',

  -- 1.4절(채널 연결 상태/발신자 정보) 최소 범위: 발신자 표시명/번호. 실제 알림톡/SMS 사업자 연동(키 발급 등)은
  -- 제품 범위 밖이며(PRD 1.4 본문), 여기서는 값 입력/검증 + 동의 게이트만 다룬다.
  sender_name text,
  sender_phone text,
  sender_consent_agreed_at timestamptz,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- AC3: 발신자 전화번호 등 개인정보를 입력하면서 동의 시각이 없으면 저장 자체를 DB가 거부한다.
  constraint sms_settings_sender_consent_required
    check (sender_phone is null or sender_phone = '' or sender_consent_agreed_at is not null)
);

alter table public.sms_notification_settings enable row level security;

-- 직원/고객은 접근 불가(PRD 1.1/1.4 "직원/고객은 접근할 수 없다") -> 오너 전용 정책만 만든다.
create policy "sms_settings_select_owner" on public.sms_notification_settings
  for select
  using (public.is_shop_owner(shop_id));

create policy "sms_settings_insert_owner" on public.sms_notification_settings
  for insert
  with check (public.is_shop_owner(shop_id));

create policy "sms_settings_update_owner" on public.sms_notification_settings
  for update
  using (public.is_shop_owner(shop_id));

grant select, insert, update on public.sms_notification_settings to authenticated;

drop trigger if exists sms_notification_settings_set_updated_at on public.sms_notification_settings;

create trigger sms_notification_settings_set_updated_at
  before update on public.sms_notification_settings
  for each row
  execute function public.set_updated_at();

-- ── 샵 생성 시 기본 설정 행 자동 생성 ────────────────────────────────────────
create or replace function public.create_default_sms_settings()
returns trigger
security definer
set search_path = public
as $$
begin
  insert into public.sms_notification_settings (shop_id) values (new.id)
  on conflict (shop_id) do nothing;
  return new;
end;
$$ language plpgsql;

drop trigger if exists shops_create_default_sms_settings on public.shops;

create trigger shops_create_default_sms_settings
  after insert on public.shops
  for each row
  execute function public.create_default_sms_settings();

-- 기존 샵 백필(이 마이그레이션 적용 이전에 만들어진 샵도 기본 설정을 갖도록).
insert into public.sms_notification_settings (shop_id)
select s.id from public.shops s
where not exists (
  select 1 from public.sms_notification_settings existing where existing.shop_id = s.id
);

-- ── 변수 치환 ────────────────────────────────────────────────────────────────
create or replace function public.render_sms_template(
  p_template text,
  p_customer_name text,
  p_service_name text,
  p_start_at timestamptz,
  p_shop_name text
) returns text
language sql
immutable
as $$
  select replace(
    replace(
      replace(
        replace(p_template, '{고객명}', coalesce(nullif(p_customer_name, ''), '고객')),
        '{서비스명}', coalesce(nullif(p_service_name, ''), '서비스')
      ),
      '{예약시각}', to_char(p_start_at at time zone 'Asia/Seoul', 'MM월 DD일 HH24:MI')
    ),
    '{샵이름}', coalesce(nullif(p_shop_name, ''), '샵')
  );
$$;

-- ── notification_queue: 리마인드 이벤트 타입 추가 + 리마인드 전용 멱등 유니크 인덱스 ──
alter table public.notification_queue
  drop constraint if exists notification_queue_event_type_check;

alter table public.notification_queue
  add constraint notification_queue_event_type_check
  check (
    event_type in (
      'reservation_created', 'reservation_confirmed', 'reservation_changed', 'reservation_cancelled',
      'reminder_3d', 'reminder_1d', 'reminder_dayof'
    )
  );

-- 리마인드는 스케줄러가 반복 호출되므로(1.2.2 "재실행되더라도 동일 예약·동일 타이밍은 1회만 적재") 같은
-- (reservation_id, event_type) 조합은 한 번만 큐에 쌓이도록 부분 유니크 인덱스로 멱등성을 강제한다.
-- 상태 이벤트(확정/변경/취소)는 여러 번 재확정될 수 있어(예: 취소 후 재확정) 이 제약에서 제외한다.
create unique index if not exists notification_queue_reminder_dedup
  on public.notification_queue (reservation_id, event_type)
  where event_type like 'reminder_%';

-- ── 트리거 보강: 예약 상태 이벤트가 샵 설정을 따르고, 오너가 저장한 문구로 렌더링되도록 한다 ──
create or replace function public.enqueue_reservation_notification()
returns trigger
security definer
set search_path = public
as $$
declare
  v_settings public.sms_notification_settings;
  v_shop_name text;
  v_message text;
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
    return new;
  end if;

  -- tg_op = 'UPDATE'인 경우만 아래로 온다. 설정 행은 shops 트리거로 항상 만들어지지만,
  -- 이 마이그레이션 적용 전 타이밍 등 예외를 대비해 없으면 즉시 기본값으로 만들고 이어간다.
  insert into public.sms_notification_settings (shop_id) values (new.shop_id)
  on conflict (shop_id) do nothing;
  select * into v_settings from public.sms_notification_settings where shop_id = new.shop_id;
  select name into v_shop_name from public.shops where id = new.shop_id;

  if (new.status = 'confirmed' and old.status is distinct from 'confirmed') then
    if v_settings.status_confirmed_enabled then
      v_message := public.render_sms_template(
        v_settings.status_confirmed_template, new.customer_name, new.service_name, new.start_at, v_shop_name
      );
      insert into public.notification_queue (shop_id, reservation_id, event_type, payload)
      values (new.shop_id, new.id, 'reservation_confirmed', jsonb_build_object(
        'start_at', new.start_at,
        'end_at', new.end_at,
        'service_name', new.service_name,
        'customer_name', new.customer_name,
        'staff_id', new.staff_id,
        'message', v_message
      ));
    end if;
  elsif (new.status = 'cancelled' and old.status is distinct from 'cancelled') then
    if v_settings.status_cancelled_enabled then
      v_message := public.render_sms_template(
        v_settings.status_cancelled_template, new.customer_name, new.service_name, new.start_at, v_shop_name
      );
      insert into public.notification_queue (shop_id, reservation_id, event_type, payload)
      values (new.shop_id, new.id, 'reservation_cancelled', jsonb_build_object(
        'start_at', new.start_at,
        'end_at', new.end_at,
        'service_name', new.service_name,
        'customer_name', new.customer_name,
        'staff_id', new.staff_id,
        'message', v_message
      ));
    end if;
  elsif (new.start_at is distinct from old.start_at or new.end_at is distinct from old.end_at) then
    if v_settings.status_changed_enabled then
      v_message := public.render_sms_template(
        v_settings.status_changed_template, new.customer_name, new.service_name, new.start_at, v_shop_name
      );
      insert into public.notification_queue (shop_id, reservation_id, event_type, payload)
      values (new.shop_id, new.id, 'reservation_changed', jsonb_build_object(
        'start_at', new.start_at,
        'end_at', new.end_at,
        'previous_start_at', old.start_at,
        'previous_end_at', old.end_at,
        'service_name', new.service_name,
        'customer_name', new.customer_name,
        'staff_id', new.staff_id,
        'message', v_message
      ));
    end if;
  end if;

  return new;
end;
$$ language plpgsql;

-- ── 리마인드 스케줄러 트리거 RPC (1.2.2) ─────────────────────────────────────
-- 실제 프로덕션이라면 pg_cron/에지 함수가 이 함수를 주기적으로 호출해야 하지만, 이 개발 샌드박스에는
-- 서비스 롤 키/DB 직접 접속이 없어 pg_cron 설정 여부를 검증할 수 없다(docs/status/dev.md 기존 기록과 동일한
-- 제약). 대신 0006과 같은 방식으로 오너/직원 앱이 포그라운드에 있는 동안 알림함 폴링에 편승해 이 함수를
-- 호출하도록 클라이언트를 구성한다(useNotificationInboxStore.pollOnce) — "예약 이벤트 또는 스케줄러 트리거"
-- 중 스케줄러 쪽을 앱이 열려 있는 동안만 근사한다는 한계는 docs/status/dev.md에 기록한다.
create or replace function public.enqueue_shop_reminders(p_shop_id uuid)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_settings public.sms_notification_settings;
  v_shop_name text;
  v_message text;
  v_row record;
  v_inserted int;
  v_total int := 0;
begin
  if not (public.is_shop_owner(p_shop_id) or public.is_shop_staff_member(p_shop_id)) then
    raise exception 'FORBIDDEN';
  end if;

  insert into public.sms_notification_settings (shop_id) values (p_shop_id)
  on conflict (shop_id) do nothing;
  select * into v_settings from public.sms_notification_settings where shop_id = p_shop_id;
  select name into v_shop_name from public.shops where id = p_shop_id;

  if v_settings.reminder_3d_enabled then
    for v_row in
      select * from public.reservations r
      where r.shop_id = p_shop_id
        and r.status = 'confirmed'
        and date_trunc('day', r.start_at at time zone 'Asia/Seoul')
          = date_trunc('day', now() at time zone 'Asia/Seoul') + interval '3 days'
    loop
      v_message := public.render_sms_template(
        v_settings.reminder_3d_template, v_row.customer_name, v_row.service_name, v_row.start_at, v_shop_name
      );
      insert into public.notification_queue (shop_id, reservation_id, event_type, payload)
      values (p_shop_id, v_row.id, 'reminder_3d', jsonb_build_object(
        'start_at', v_row.start_at, 'end_at', v_row.end_at,
        'service_name', v_row.service_name, 'customer_name', v_row.customer_name,
        'staff_id', v_row.staff_id, 'message', v_message
      ))
      on conflict (reservation_id, event_type) where event_type like 'reminder_%' do nothing;
      get diagnostics v_inserted = row_count;
      v_total := v_total + v_inserted;
    end loop;
  end if;

  if v_settings.reminder_1d_enabled then
    for v_row in
      select * from public.reservations r
      where r.shop_id = p_shop_id
        and r.status = 'confirmed'
        and date_trunc('day', r.start_at at time zone 'Asia/Seoul')
          = date_trunc('day', now() at time zone 'Asia/Seoul') + interval '1 day'
    loop
      v_message := public.render_sms_template(
        v_settings.reminder_1d_template, v_row.customer_name, v_row.service_name, v_row.start_at, v_shop_name
      );
      insert into public.notification_queue (shop_id, reservation_id, event_type, payload)
      values (p_shop_id, v_row.id, 'reminder_1d', jsonb_build_object(
        'start_at', v_row.start_at, 'end_at', v_row.end_at,
        'service_name', v_row.service_name, 'customer_name', v_row.customer_name,
        'staff_id', v_row.staff_id, 'message', v_message
      ))
      on conflict (reservation_id, event_type) where event_type like 'reminder_%' do nothing;
      get diagnostics v_inserted = row_count;
      v_total := v_total + v_inserted;
    end loop;
  end if;

  if v_settings.reminder_dayof_enabled then
    for v_row in
      select * from public.reservations r
      where r.shop_id = p_shop_id
        and r.status = 'confirmed'
        and r.start_at > now()
        and r.start_at <= now() + interval '2 hours'
    loop
      v_message := public.render_sms_template(
        v_settings.reminder_dayof_template, v_row.customer_name, v_row.service_name, v_row.start_at, v_shop_name
      );
      insert into public.notification_queue (shop_id, reservation_id, event_type, payload)
      values (p_shop_id, v_row.id, 'reminder_dayof', jsonb_build_object(
        'start_at', v_row.start_at, 'end_at', v_row.end_at,
        'service_name', v_row.service_name, 'customer_name', v_row.customer_name,
        'staff_id', v_row.staff_id, 'message', v_message
      ))
      on conflict (reservation_id, event_type) where event_type like 'reminder_%' do nothing;
      get diagnostics v_inserted = row_count;
      v_total := v_total + v_inserted;
    end loop;
  end if;

  return v_total;
end;
$$;

grant execute on function public.enqueue_shop_reminders(uuid) to authenticated;
