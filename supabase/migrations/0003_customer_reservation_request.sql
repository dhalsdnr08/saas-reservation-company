-- 고객용 예약 신청 화면 (백로그 3번): 비로그인 고객이 샵 정보와 예약 가능 시간대를 조회하고
-- 예약을 신청(status='pending')할 수 있도록 공개 뷰 + 정책을 추가한다.
-- product-spec.md 원칙 유지:
--   1) shop_id 기반 멀티테넌시 -> 아래 뷰/정책도 모두 shop_id를 기준으로 조회한다.
--   2) 비동기 알림 큐 -> 기존 0002의 트리거(enqueue_reservation_notification)가
--      INSERT 주체(운영자/고객)를 구분하지 않고 그대로 동작하므로 추가 변경이 필요 없다.

grant usage on schema public to anon, authenticated;

-- 샵 이름/업종만 공개 노출 (전화번호/주소 등 민감 정보는 제외)
create or replace view public.shop_public_profiles as
select id, name, category
from public.shops;

grant select on public.shop_public_profiles to anon, authenticated;

-- 예약 가능 시간대 조회용: 개인정보(고객명/연락처/메모) 없이 시간대만 공개.
-- 취소된 예약은 다시 예약 가능한 시간대이므로 제외한다.
create or replace view public.public_reservation_slots as
select shop_id, start_at, end_at, status
from public.reservations
where status in ('pending', 'confirmed');

grant select on public.public_reservation_slots to anon, authenticated;

-- 익명 고객도 상태를 'pending'으로만 예약을 신청할 수 있도록 허용한다.
-- 기존 "reservations_insert_own_shop" 정책(운영자 전용)과는 별개의 permissive 정책으로 추가되며,
-- 두 정책은 OR로 결합되어 운영자는 기존처럼 모든 상태로, 익명/로그인 고객은 pending으로만 등록 가능하다.
create policy "reservations_insert_public_pending" on public.reservations
  for insert
  to anon, authenticated
  with check (status = 'pending');

-- 동시에 같은 시간대에 여러 예약이 들어오는 경합(더블부킹)을 DB 레벨에서 막는다.
-- 화면(고객용/운영자용) 모두 이 제약을 신뢰하고, 신청 실패 시 재조회 후 안내하는 방식으로 대응한다.
create extension if not exists btree_gist;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'reservations_no_overlap'
  ) then
    alter table public.reservations
      add constraint reservations_no_overlap
      exclude using gist (
        shop_id with =,
        tstzrange(start_at, end_at) with &&
      )
      where (status <> 'cancelled');
  end if;
end $$;
