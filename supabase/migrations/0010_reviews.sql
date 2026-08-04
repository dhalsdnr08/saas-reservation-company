-- 리뷰/평점 (백로그 11번), docs/prd/10-13-remaining-features.md 2절 +
-- outbox/review-design-reconciliation-2026-08-03.md(08-02 기본 채택 + 08-01 보완) 반영.
-- product-spec.md 원칙 유지:
--   1) shop_id 기반 멀티테넌시 -> reviews.shop_id, 조회/RPC 모두 shop_id로 귀속.
--   2) 비동기 알림 큐 -> 이번 범위는 "큐에 적재"할 신규 이벤트가 없다(리뷰 요청 발송 채널 자체가 아직
--      없음, 백로그 10번과 동일한 한계). 대신 0009의 enqueue_shop_reminders와 동일한 패턴으로,
--      "완료된 예약에 리뷰 토큰을 발급"하는 것도 지연 트리거라서 pg_cron이 없는 이 샌드박스에서는
--      오너/직원 앱의 알림함 폴링에 편승한다(issue_shop_review_tokens, 앱에서 호출).
--   3) 개인정보 동의 체크박스 -> 리뷰 코멘트는 기존 예약 동의 범위를 넘어서는지 법무 검토 대기 중
--      (inbox/legal-request-2026-08-04.md). 디자인 조율 결과(08-02 6절)에 따라 이번 1차 구현은
--      동의 체크박스 대신 공개 범위 안내 문구만 두고, 법무 회신 후 필요하면 체크박스로 보강한다.
--
-- 설계 판단(디자인 조율 문서 그대로):
--   - "완료" 상태는 신규 컬럼 없이 status='confirmed' AND end_at < now()로 파생(CRM/SMS 때와 동일 원칙).
--   - 리뷰 열람: 팀 공유(오너+활성 직원, 0005의 is_shop_owner/is_shop_staff_member 재사용).
--     답글 작성/수정만 오너 전용.
--   - 리뷰 제출: review_token 정확히 일치하는 1건만 조회/제출 가능한 익명(anon) RPC 경로
--     (0005의 accept_staff_invite와 동일한 "코드를 모르면 목록 자체를 볼 수 없다" 원칙).
--   - 토큰은 제출 후에도 무효화하지 않는다 — 같은 링크로 재진입 시 "이미 작성된 리뷰"를 읽기 전용으로
--     보여줘야 하므로(08-01 보완 사항), submit_review는 재호출 시 에러 대신 기존 제출 내용을 반환한다.

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops (id) on delete cascade,
  reservation_id uuid not null unique references public.reservations (id) on delete cascade,
  review_token uuid not null unique default gen_random_uuid(),
  rating int check (rating between 1 and 5),
  comment text,
  submitted_at timestamptz,
  owner_reply text,
  owner_replied_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- 제출 완료(submitted_at 존재)라면 반드시 평점이 있어야 한다(코멘트는 선택, 평점은 필수).
  constraint reviews_rating_required_if_submitted check (submitted_at is null or rating is not null)
);

create index if not exists reviews_shop_id_idx on public.reviews (shop_id);
create index if not exists reviews_shop_id_submitted_at_idx on public.reviews (shop_id, submitted_at desc);

alter table public.reviews enable row level security;

-- 열람: 팀 공유(오너+활성 직원). AC2/AC3: 다른 shop_id의 리뷰는 조회할 수 없다.
create policy "reviews_select_team_shared" on public.reviews
  for select
  using (public.is_shop_owner(shop_id) or public.is_shop_staff_member(shop_id));

-- 답글 작성/수정은 오너 전용. rating/comment는 고객이 RPC로만 채우고 클라이언트는 직접 쓰지 않지만,
-- staff/services 테이블과 동일하게 "오너는 팀 데이터에 대해 이미 신뢰된 전체 쓰기 권한을 가진다"는
-- 기존 원칙을 그대로 따라 컬럼 단위 제한 없이 update를 오너에게 허용한다(앱은 owner_reply/owner_replied_at만 갱신).
create policy "reviews_update_owner" on public.reviews
  for update
  using (public.is_shop_owner(shop_id))
  with check (public.is_shop_owner(shop_id));

grant select, update on public.reviews to authenticated;

drop trigger if exists reviews_set_updated_at on public.reviews;

create trigger reviews_set_updated_at
  before update on public.reviews
  for each row
  execute function public.set_updated_at();

-- ── 고객 제출/조회: RPC 2개 (익명, "토큰 1건만" 원칙) ──────────────────────────
create or replace function public.get_review_prompt(p_review_token uuid)
returns table (
  review_id uuid,
  shop_name text,
  service_name text,
  start_at timestamptz,
  rating int,
  comment text,
  submitted_at timestamptz
)
language sql
security definer
set search_path = public
stable
as $$
  select r.id, sh.name, res.service_name, res.start_at, r.rating, r.comment, r.submitted_at
  from public.reviews r
  join public.reservations res on res.id = r.reservation_id
  join public.shops sh on sh.id = r.shop_id
  where r.review_token = p_review_token;
$$;

grant execute on function public.get_review_prompt(uuid) to anon, authenticated;

create or replace function public.submit_review(p_review_token uuid, p_rating int, p_comment text)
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
  -- (08-01 보완: "이미 작성됨" 상태를 무효 링크 에러와 분리, 08-02 5-2절 그대로).
  if v_submitted_at is not null then
    return query
    select r.id, sh.name, r.rating, r.comment, r.submitted_at
    from public.reviews r
    join public.shops sh on sh.id = r.shop_id
    where r.id = v_review_id;
    return;
  end if;

  update public.reviews
  set rating = p_rating,
      comment = nullif(trim(both from coalesce(p_comment, '')), ''),
      submitted_at = now()
  where id = v_review_id;

  return query
  select r.id, sh.name, r.rating, r.comment, r.submitted_at
  from public.reviews r
  join public.shops sh on sh.id = r.shop_id
  where r.id = v_review_id;
end;
$$;

grant execute on function public.submit_review(uuid, int, text) to anon, authenticated;

-- ── 토큰 발급: 완료된 예약(확정 + 종료시각 경과)에 리뷰 행을 멱등하게 생성 ──────────────
-- reservation_id에 unique 제약이 있어 동일 예약에 중복 행이 생기지 않는다(멱등성).
-- 실제 서버 스케줄(pg_cron)이 없는 이 샌드박스에서는 0009의 enqueue_shop_reminders와 동일하게
-- 오너/직원 앱의 알림함 폴링에 편승해 호출한다 — 앱이 닫혀 있으면 토큰 발급도 지연되는 것이
-- 알려진 한계다(docs/status/dev.md에 기록, 백로그 10번 리마인드 때와 동일한 제약).
create or replace function public.issue_shop_review_tokens(p_shop_id uuid)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_total int;
begin
  if not (public.is_shop_owner(p_shop_id) or public.is_shop_staff_member(p_shop_id)) then
    raise exception 'FORBIDDEN';
  end if;

  insert into public.reviews (shop_id, reservation_id)
  select r.shop_id, r.id
  from public.reservations r
  where r.shop_id = p_shop_id
    and r.status = 'confirmed'
    and r.end_at < now()
  on conflict (reservation_id) do nothing;

  get diagnostics v_total = row_count;
  return v_total;
end;
$$;

grant execute on function public.issue_shop_review_tokens(uuid) to authenticated;
