# 다음 기능 제안 (운영 부서 작성 - 2026-07-28 기준, 내일 작업용)

## 우선순위 1: 고객용 예약 신청 화면 — 선행 인프라 (백로그 3번 착수 준비)
디자인 설계(`outbox/design-customer-reservation-request-2026-07-28.md`)는 완료되었으나, 설계 문서가 명시한 대로 화면 구현보다 **먼저** 아래 DB 작업이 필요합니다.
- `shops`에 대해 `shop_id`만으로 `name`/`category` 등 최소 정보를 읽을 수 있는 공개 SELECT 정책(RLS) 추가 — 주소/전화번호 등 민감 필드는 제외
- `reservations`의 개인정보 컬럼(고객 이름/전화번호/메모)을 가리고 `start_at`/`end_at`/`status`만 노출하는 공개 뷰(예: `public_reservation_slots`) 신설
- 익명 사용자가 `status='pending'`으로만 신규 예약을 INSERT할 수 있도록 제한하는 정책 추가
- 위 인프라가 준비된 후 `app/screens/CustomerReservationRequestScreen.tsx` 구현 착수 (설계 문서의 4단계 스텝 흐름 참고)

## 우선순위 2: 법무 회신 없이 진행 시 리스크 관리
법무 검토 요청(`inbox/legal-request-2026-07-27.md`, `inbox/legal-request-2026-07-28.md`)이 이틀째 미회신입니다. 법무 회신 전에 고객 개인정보 수집 화면(백로그 3번)을 프로덕션에 공개하는 것은 피하고, 개발은 인프라/화면 구현까지만 진행한 뒤 동의 문구·수집 항목은 법무 회신 후 반영하는 것을 권장합니다.

## 우선순위 3: 어제자 미검증 항목 마무리 (백로그 1·2번)
`shops`/`reservations` 마이그레이션의 실제 Supabase 적용, RLS·트리거 동작 검증이 계속 미뤄지고 있습니다. 여력이 되면 신규 기능보다 이 검증 부채를 먼저 해소하는 것을 고려해주세요.

## 참고
- 제품 원칙(비타협): shop_id 기반 멀티테넌시, 알림 비동기 큐 처리 — 모든 기능이 이 원칙을 따를 것.
- 근거: `docs/product-spec.md` 백로그, `docs/status.md` 2026-07-28 기록, `outbox/design-customer-reservation-request-2026-07-28.md`.
