# 법무 검토 요청 - 2026-07-28

## 배경
백로그 2번 "예약 캘린더 (샵 운영자용)"를 구현하면서 `reservations` 테이블에 고객 개인정보(이름, 연락처)를 새로 수집하기 시작했습니다. 어제(2026-07-27) 요청드린 샵 운영자 개인정보 건에 이어, 이번에는 **최종 고객(예약자)의 개인정보**가 처음 저장 대상에 포함됩니다.

## 현재 구현
- `reservations` 테이블: `customer_name`(필수), `customer_phone`(선택), `memo`(자유 텍스트) 저장 (`supabase/migrations/0002_create_reservations.sql`)
- 아직 고객이 직접 예약을 신청하는 화면은 없고, **샵 운영자가 대신 입력**하는 구조입니다 (전화/방문 예약을 운영자가 캘린더에 기록하는 방식).
- 예약 생성/상태 변경 시 `notification_queue` 테이블에 알림 큐 레코드가 쌓입니다 (`supabase/migrations/0003_create_notification_queue.sql`). payload에 고객 이름과 예약 시간이 포함됩니다. 아직 실제 SMS/푸시 발송 로직은 없습니다(큐 적재까지만 구현).

## 검토 요청 사항
1. 운영자가 고객을 대신해 이름/연락처를 입력하는 구조에서, 고객 본인 동의 없이 수집·저장해도 되는지 (전화/방문 예약 관행 대비 법적 근거)
2. `memo`(자유 텍스트 메모) 필드에 운영자가 민감정보(예: 건강정보 - 피부관리/골프레슨 특이사항 등)를 적을 가능성이 있는데, 별도 안내/제한이 필요한지
3. `notification_queue.payload`에 고객 이름이 평문 jsonb로 저장되는데, 알림 발송 완료 후 즉시 삭제/마스킹해야 하는지, 보관 기간 가이드
4. 예약 취소/노쇼 시 고객 데이터 보관 기간 (예: N일 후 자동 삭제 필요 여부)
5. 향후 "고객용 예약 신청 화면"(백로그 3번)이 생기면 고객이 직접 개인정보를 입력하게 되는데, 그 시점에 필요한 동의 문구를 미리 준비해둘 수 있는지

## 참고
- 관련 파일: `app/screens/ReservationCalendarScreen.tsx`, `app/store/useReservationStore.ts`, `supabase/migrations/0002_create_reservations.sql`, `supabase/migrations/0003_create_notification_queue.sql`
- 어제 요청 건(샵 운영자 개인정보): `inbox/legal-request-2026-07-27.md` (아직 미회신 상태로 보입니다. 함께 검토 부탁드립니다.)
