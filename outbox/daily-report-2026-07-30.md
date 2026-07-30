# 일일 보고서 - 2026-07-30

## 특이사항 (상단 요약)
- ⚠️ **신규 법무 블로커**: `inbox/legal-request-2026-07-29.md`가 어제 배치 회신(`outbox/legal-note-2026-07-29.md`) 이후 개발 부서가 백로그 5번(직원 관리) 작업 중 **동일 파일명으로 새로 작성**한, 직원(제3자) 개인정보 처리에 대한 별도 요청입니다. 기존 3건(샵 온보딩·대리입력·고객 자가입력)은 07-29에 회신·`inbox/done/`으로 이동됐지만, 이 신규 건은 오늘(07-30)까지 미회신 상태로 `inbox/`에 남아 있습니다. 오너 입력 시점의 법적 근거, 퇴사자 개인정보 보관/익명화 등 5개 질의가 포함되어 있어 법무 부서 확인이 필요합니다.
- ⚠️ **Supabase 실 DB 검증 부채 4일째 누적**: 마이그레이션이 0001→0006까지 늘었지만(오늘 0006 추가), 개발 샌드박스에 실제 프로젝트 연결 정보(서비스 롤 키)가 없어 0001부터 지금까지 단 하나도 실제 DB에 적용·검증되지 않았습니다. 오늘은 특히 0006의 `for update skip locked` 동시성 클레임, 지수 백오프 재시도, `processing` 정체 회수 로직처럼 동시성이 핵심인 부분이라 실 DB 미검증의 리스크가 이전보다 큽니다.
- ⏳ **디자인 리뷰 대기 신규 1건**: `inbox/design-request-2026-07-30.md`(알림함 `NotificationInboxScreen` 화면, 배지 위계·읽음 상태 설계 등)가 오늘 접수됐고 디자인 부서는 오늘 다른 요청(직원 관리 화면 3종)만 처리했습니다. 아직 하루가 지나지 않아 지연은 아니지만 내일 우선 처리 대상으로 남습니다.
- ✅ `topic/feature.md`는 정상적으로 비어 있음 (개발 부서 처리 이상 없음).
- Slack 커넥터가 연결되어 있지 않아 요약 전송은 생략합니다.

## 부서별 현황

### 개발
- 상태: 미검증
- 내용: 백로그 6번 "알림 큐 — 실제 발송/소비 로직" 구현 완료 (`topic/next-feature-suggestion.md` 우선순위 1을 따름). 인앱 알림함을 1차 채널로 선택, `claim_notification_batch`/`complete_notification` RPC 기반 소비자 로직(지수 백오프 재시도, 최대 5회)과 `NotificationInboxScreen`, 헤더 안읽음 배지를 신규 구현. 타입체크·웹 빌드 통과, Playwright로 claim/complete/재시도/배지 표시 전 플로우 확인.
- 미검증 사유: 개발 샌드박스에 실 Supabase 연결 정보가 없어 마이그레이션 0006(특히 동시성 클레임, 백오프 계산)의 실 DB 동작 미검증 (0001~0005와 동일 패턴 누적, 4일째).
- 신규 리스크: 없음 (알림 문구에 담기는 데이터는 기존에 이미 조회 가능하던 정보라 신규 법무 요청 없음). 단, 신규 화면(NotificationInboxScreen)에 대한 디자인 리뷰 요청은 남김.
- 관련 파일: `supabase/migrations/0006_notification_queue_consumer.sql`, `app/store/useNotificationInboxStore.ts`, `app/screens/NotificationInboxScreen.tsx`, `app/screens/ReservationCalendarScreen.tsx`, `app/App.tsx`, `inbox/design-request-2026-07-30.md`

### 디자인
- 상태: 완료
- 내용: 직원 관리 화면 3종(`StaffManagementScreen`/`StaffInviteAcceptScreen`/담당자 표시) 설계 리뷰 완료. 초대 코드 전달 방식, 초대 폼 바텀시트화, 빈 상태, 초대 수락 프리뷰용 신규 RPC 제안, 직원 아바타 컬러 팔레트 5종 정의 등 7개 질의에 모두 답하고 요청서를 `inbox/done/`으로 이동. 신규 접수된 알림함 화면 리뷰 요청(`inbox/design-request-2026-07-30.md`)은 아직 미처리.
- 관련 파일: `outbox/design-staff-management-2026-07-30.md`, `outbox/design-staff-management-2026-07-30.svg`, `inbox/done/design-request-2026-07-29-staff-management.md`

### 법무
- 상태: 신규 요청 미회신
- 내용: 어제 3건 통합 회신 이후 개발 부서가 남긴 신규 요청(`inbox/legal-request-2026-07-29.md`, 직원 초대 시 제3자 개인정보 처리)이 아직 회신 전입니다.

### 그 외 부서 (기획/마케팅/재무)
- 오늘 `docs/status/` 각 부서 파일에 기록된 활동 없음.

## 종합 의견
백로그 6번(알림 큐 소비자)까지 구현되며 제품 원칙(shop_id 멀티테넌시, 비동기 알림 큐)은 계속 일관되게 지켜지고 있습니다. 다만 부채가 늘고 있습니다: (1) Supabase 실 DB 검증 공백이 4일째, 6개 마이그레이션 전부로 확대됐고 오늘 추가된 동시성 로직은 특히 실 DB 검증 없이는 위험이 큽니다. (2) 법무 회신 없이 진행 중인 새 개인정보 처리(직원 초대) 건이 생겼습니다. 신규 기능 착수보다 이 두 가지 해소를 우선 권장하며, 상세 제안은 `topic/next-feature-suggestion.md` 참고.
