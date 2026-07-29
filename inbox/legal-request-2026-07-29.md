# 법무 검토 요청 - 2026-07-29

## 배경
백로그 3번 "고객용 예약 신청 화면"(`CustomerReservationRequestScreen`)을 구현했습니다. 이전(07-27) 요청까지는 **샵 운영자가 고객을 대신해** 이름/연락처를 입력하는 구조였지만, 이번에는 처음으로 **고객 본인이 로그인 없이 직접** 자신의 이름/전화번호/메모를 입력해 서버에 저장합니다(`public.reservations`에 익명(anon) 역할로 INSERT).

## 현재 구현
- 익명 사용자도 `status='pending'`으로만 `reservations`에 INSERT 가능하도록 RLS 정책 추가(`supabase/migrations/0003_customer_reservation_request.sql`, `reservations_insert_public_pending`).
- 화면에는 아직 개인정보 수집 동의 체크박스나 안내 문구가 없습니다. (디자인 산출물 `outbox/design-customer-reservation-request-2026-07-28.md`에서도 "향후 준비 필요"로 명시된 항목입니다.)
- 예약 신청 시 기존 알림 큐 트리거가 그대로 동작해 `notification_queue`에 고객 이름/시간이 담긴 이벤트가 쌓입니다(주체가 운영자든 고객이든 트리거는 구분하지 않음).

## 검토 요청 사항
1. 고객이 본인 개인정보를 직접 입력해 저장하는 첫 사례이므로, 이 시점에는 (운영자 대리입력과 달리) 명시적 수집·이용 동의 절차/체크박스가 필요하다고 보는데 맞는지, 필요하다면 문구를 07-27/07-28 요청 건과 함께 회신 부탁드립니다.
2. 고객이 예약 신청을 취소하고 싶을 때(아직 화면 없음) 본인 데이터 열람/삭제 요청 처리 방법에 대한 가이드가 필요한지.
3. 07-27, 07-28에 각각 요청드린 개인정보 관련 건이 아직 회신 전으로 보입니다. 함께 검토 부탁드립니다.

## 참고
- 관련 파일: `app/screens/CustomerReservationRequestScreen.tsx`, `app/store/useCustomerReservationRequestStore.ts`, `supabase/migrations/0003_customer_reservation_request.sql`
- 이전 요청: `inbox/legal-request-2026-07-27.md`, `inbox/legal-request-2026-07-28.md`
