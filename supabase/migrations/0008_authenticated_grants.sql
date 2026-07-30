-- 긴급 수정: 0001~0006이 base table(shops/reservations/staff/notification_queue)에
-- 명시적 GRANT 문을 빠뜨린 문제를 바로잡는다.
--
-- 어떻게 발견했는가: 이번 개발 사이클에서 처음으로 개발 샌드박스가 이 프로젝트의 실제 Supabase REST
-- 엔드포인트에 도달할 수 있었다(이전 3일간은 net::ERR_CONNECTION_RESET으로 네트워크 자체가 막혀 있었음,
-- docs/status/dev.md 2026-07-29 기록 참고). anon publishable key로 실제 REST 호출을 해보니:
--   curl .../rest/v1/shops       -> 42501 permission denied for table shops
--   curl .../rest/v1/reservations -> 42501 permission denied for table shops (참조 테이블 오류)
--   curl .../rest/v1/notification_queue -> 42501 permission denied for table notification_queue
--   curl .../rest/v1/shop_public_profiles      -> 정상 응답 (실제 샵 데이터 반환됨)
--   curl .../rest/v1/public_reservation_slots   -> 정상 응답 (실제 예약 슬롯 반환됨)
-- PostgREST 에러 메시지가 직접 알려준다: "Grant the required privileges to the current role with:
-- GRANT SELECT ON public.shops TO anon". 즉 RLS 정책은 이미 올바르게 존재하지만(0001/0002/0005),
-- RLS는 "행 단위" 필터일 뿐이고 그 이전 단계인 표준 SQL GRANT(테이블/뷰 단위 권한)가 없으면 PostgREST가
-- RLS를 평가하기도 전에 거부한다. 0003만 뷰에 grant select를 명시했고(그래서 두 뷰는 실제로 동작했다),
-- 0001(shops)·0002(reservations, notification_queue)·0005(staff)의 base table에는 어떤 grant 문도
-- 없었다는 것을 마이그레이션 원본에서 재확인함(grep -i grant 결과 0003/0005(함수)/0006(함수)뿐).
--
-- 영향 범위: 서비스 롤 키 없이도 이번에 확인됐듯, 이 grant 누락은 RLS 정합성과 무관하게 오너/직원
-- (signInAnonymously로 얻는 'authenticated' 역할)의 모든 shops/reservations/staff 조회·등록·수정과
-- 고객(비로그인 'anon' 역할)의 예약 신청(reservations insert)을 전부 막는다 — 즉 실 DB에 0001~0006을
-- 그대로 적용해도 앱이 전혀 동작하지 않았을 것이다. 4일째 "미검증"으로만 기록되던 리스크가 실제로는
-- "미검증"이 아니라 "이대로면 확정적으로 실패"였음을 이번에 처음 확인했다(운영 부서 인지 필요,
-- topic/next-feature-suggestion.md 우선순위 1과 관련).
--
-- 수정 방침: 이미 다른 곳(SQL Editor 등)에 적용됐을 수 있는 0001/0002/0005 원본 파일은 그대로 두고
-- (적용된 마이그레이션을 사후 수정하지 않는다), 누락된 GRANT만 새 마이그레이션으로 추가한다.

grant select, insert, update on public.shops to authenticated;

grant select, insert, update on public.reservations to authenticated;
grant insert on public.reservations to anon;

grant select, insert, update on public.staff to authenticated;

grant select on public.notification_queue to authenticated;
