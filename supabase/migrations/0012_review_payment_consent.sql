-- 리뷰·결제 동의 체크박스 (topic/feature.md 2026-08-05 지시, 법무 회신 반영)
-- 출처: outbox/legal-note-2026-08-05.md 2절(리뷰)·3절(결제), docs/legal/consent-templates.md 7·8절.
-- product-spec.md 원칙 유지:
--   1) shop_id 멀티테넌시 -> 이번 변경은 기존 reviews/payments 테이블에 컬럼만 추가, shop_id 구조 변경 없음.
--   2) 비동기 알림 큐 -> 이번 변경과 무관(신규 알림 이벤트 없음).
--   3) 개인정보 수집 화면엔 동의 체크박스 필수 -> 지금까지 리뷰(0010)는 안내 문구만, 결제(0011)는
--      신규 개인정보 수집이 없다고 판단해 체크박스가 없었으나, 법무 회신으로 둘 다 체크박스 신설이
--      확정됨. 기존 shops/reservations/staff/sms_notification_settings와 동일한 "*_consented_at 컬럼 +
--      제출/시작 시점 RPC가 함께 기록" 패턴을 그대로 따른다.
--
-- 서버 측 강제(클라이언트 검증 우회 방지, 0009의 sms_settings_sender_consent_required와 동일 원칙):
--   - reviews: 제출 완료(submitted_at) 상태면 반드시 customer_consented_at도 있어야 한다는 체크 제약 추가.
--   - payments: 결제 확정(status='paid') 상태면 반드시 customer_consented_at도 있어야 한다는 체크 제약 추가.
--     (webhook이 유일한 상태 확정 경로이므로, 이 제약은 "동의 기록 없이 paid로 확정되는" 경로 자체를 DB가 막는다.)

-- ── reviews: 동의 시각 컬럼 + 제출 시 필수화 ──────────────────────────────────────
alter table public.reviews
  add column if not exists customer_consented_at timestamptz;

alter table public.reviews
  drop constraint if exists reviews_consent_required_if_submitted;

alter table public.reviews
  add constraint reviews_consent_required_if_submitted
    check (submitted_at is null or customer_consented_at is not null);

-- submit_review는 인자 개수가 바뀌므로(3개 -> 4개) 같은 시그니처로 create or replace할 수 없다.
-- 기존 3-인자 함수를 명시적으로 지워야 anon이 동의 없이 구버전을 계속 호출하는 우회 경로가 남지 않는다.
drop function if exists public.submit_review(uuid, int, text);

create or replace function public.submit_review(
  p_review_token uuid,
  p_rating int,
  p_comment text,
  p_consented_at timestamptz
)
returns table (
  review_id uuid,
  shop_name text,
  rating int,
  comment text,
  submitted_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_review_id uuid;
  v_submitted_at timestamptz;
begin
  if p_rating is null or p_rating < 1 or p_rating > 5 then
    raise exception 'INVALID_RATING';
  end if;

  select r.id, r.submitted_at into v_review_id, v_submitted_at
  from public.reviews r
  where r.review_token = p_review_token
  for update;

  if v_review_id is null then
    raise exception 'REVIEW_TOKEN_NOT_FOUND';
  end if;

  -- 이미 제출된 토큰으로 재호출되면(재클릭 등) 에러 대신 기존 제출 내용을 그대로 반환한다
  -- (0010의 08-01 보완 사항 그대로 유지 — 읽기 전용 재조회이므로 동의 여부를 다시 검증하지 않는다).
  if v_submitted_at is not null then
    return query
    select r.id, sh.name, r.rating, r.comment, r.submitted_at
    from public.reviews r
    join public.shops sh on sh.id = r.shop_id
    where r.id = v_review_id;
    return;
  end if;

  -- 신규 제출은 동의 시각 없이는 거부한다(consent-templates.md 7절 "미동의 시 등록하기 버튼 비활성화"를
  -- 서버 단에서도 강제 — 클라이언트가 disabled 상태를 우회해 직접 RPC를 호출해도 막힌다).
  if p_consented_at is null then
    raise exception 'CONSENT_REQUIRED';
  end if;

  update public.reviews
  set rating = p_rating,
      comment = nullif(trim(both from coalesce(p_comment, '')), ''),
      submitted_at = now(),
      customer_consented_at = p_consented_at
  where id = v_review_id;

  return query
  select r.id, sh.name, r.rating, r.comment, r.submitted_at
  from public.reviews r
  join public.shops sh on sh.id = r.shop_id
  where r.id = v_review_id;
end;
$$;

grant execute on function public.submit_review(uuid, int, text, timestamptz) to anon, authenticated;

-- ── payments: 동의 시각 컬럼 + 결제 확정 시 필수화 ─────────────────────────────────
alter table public.payments
  add column if not exists customer_consented_at timestamptz;

alter table public.payments
  drop constraint if exists payments_consent_required_if_paid;

alter table public.payments
  add constraint payments_consent_required_if_paid
    check (status <> 'paid' or customer_consented_at is not null);

-- 결제 시작(create_payment_intent)은 화면 진입 시 자동으로 호출돼 동의 체크 이전에 실행되므로
-- (금액을 먼저 보여줘야 체크박스 문구의 "결제 금액" 맥락이 성립), 동의 기록은 별도의 작은 RPC로 분리한다.
-- PaymentStep은 고객이 체크박스를 켜고 "결제하기"를 누르는 시점에 이 함수를 먼저 호출한 뒤에만
-- PG 체크아웃 URL을 연다(consent-templates.md 8절 "미동의 시 결제하기 버튼 비활성화").
-- payments 테이블은 client insert/update 정책이 전혀 없으므로(0011 설계 그대로 유지) 이 기록도
-- security definer RPC로만 가능하다 — "클라이언트 단독 처리 금지" 원칙은 결제 상태(성공/실패) 확정에
-- 대한 것이지 동의 메타데이터 기록과는 무관하지만, payments 테이블 자체의 "쓰기는 RPC로만" 설계는 그대로 따른다.
create or replace function public.record_payment_consent(p_payment_id uuid, p_consented_at timestamptz)
returns table (payment_id uuid, customer_consented_at timestamptz)
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_consented_at is null then
    raise exception 'CONSENT_REQUIRED';
  end if;

  update public.payments
  set customer_consented_at = coalesce(customer_consented_at, p_consented_at),
      updated_at = now()
  where id = p_payment_id;

  if not found then
    raise exception 'PAYMENT_NOT_FOUND';
  end if;

  return query
  select p.id, p.customer_consented_at from public.payments p where p.id = p_payment_id;
end;
$$;

grant execute on function public.record_payment_consent(uuid, timestamptz) to anon, authenticated;
