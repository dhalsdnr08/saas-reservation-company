# 일일 보고서 - 2026-07-31

## 특이사항 (상단 요약)
- 🚨 **[신규] 실 서비스 DB가 사실상 동작 불능 상태임을 오늘 처음 확인**: 개발 부서가 anon key로 실 Supabase 프로젝트에 읽기 전용 REST 요청을 보내 확인한 결과, `shops`/`reservations`/`notification_queue`는 `42501 permission denied`(GRANT 누락, 0008 미적용), `staff`/`services`는 `PGRST205`(테이블 자체가 스키마 캐시에 없음, 0005·0007 미적용)를 반환했습니다. 정상 응답은 0003의 공개 뷰(`shop_public_profiles`, `public_reservation_slots`) 두 개뿐입니다. 즉 오너/직원 로그인 후 샵·예약·직원·서비스 조회가 전부 막혀 있고, 개발 샌드박스에는 서비스 롤 키가 없어 개발 부서 권한으로는 이 이상 해결할 수 없습니다. **사람이 Supabase 대시보드 SQL Editor에서 마이그레이션 0001~0008을 순서대로 직접 적용해야 하는 블로커**입니다 (관련 파일: `supabase/README.md`).
- ⚠️ **법무 회신 3일째 미회신**: `inbox/legal-request-2026-07-29.md`(직원 초대 시 제3자 개인정보 처리, 07-29 접수)가 오늘도 회신 전입니다. `StaffManagementScreen`/`StaffInviteAcceptScreen`은 계속 정식 프로덕션 공개 보류 권장 상태입니다.
- ⏳ **[신규] 법무 요청 1건 추가**: `inbox/legal-request-2026-07-31.md`(고객 관리 CRM 화면의 예약 이력 취합·재방문 분석이 기존 "예약 접수" 동의 범위를 넘는지 여부, 4개 질의)가 오늘 접수됐습니다. 아직 하루가 지나지 않아 지연은 아니나, `CustomerManagementScreen`도 회신 전까지 정식 공개 보류가 권장됩니다.
- ✅ 디자인 부서가 inbox에 대기 중이던 요청 3건(알림함/서비스 관리/전체 IA)을 모두 처리 완료. 백로그 8번(하단 탭 내비게이션)의 설계가 오늘 나와 내일 개발 착수가 가능합니다.
- ✅ `topic/feature.md`는 정상적으로 비어 있음 (개발 부서 처리 이상 없음).
- Slack 커넥터가 연결되어 있지 않아 요약 전송은 생략합니다.

## 부서별 현황

### 개발
- 상태: 참고(DB 감사) / 미검증(신규 기능)
- 내용: (1) Supabase 실 DB 검증 부채(4일째 누적) 관련 감사를 진행해 위 신규 블로커를 확정함 — 이전까지 "서비스 롤 키가 없어 미검증"으로만 기록되던 리스크가 실제로는 "이대로면 무조건 실패"였음을 anon key 읽기 요청만으로 확인. (2) `topic/feature.md`가 비어 있어 `topic/next-feature-suggestion.md`(07-30자) 우선순위 3에 따라 백로그 9번 "고객 관리(CRM)"를 구현(`CustomerManagementScreen`, 신규 테이블 없이 `reservations`를 전화번호/이름 기준으로 클라이언트에서 그룹핑). 타입체크·웹 빌드 통과, Playwright로 방문 이력 그룹핑/재방문 배지/검색/네비게이션 확인. 신규 법무 요청(`inbox/legal-request-2026-07-31.md`) 남김.
- 관련 파일: `supabase/README.md`, `app/screens/CustomerManagementScreen.tsx`, `app/store/useCustomerManagementStore.ts`, `app/types/customer.ts`, `inbox/legal-request-2026-07-31.md`

### 디자인
- 상태: 완료
- 내용: inbox에 대기 중이던 요청 3건을 모두 처리. (1) 알림함: "일정 변경"과 "신규 예약" 배지 색 충돌 문제를 발견해 `StatusBadge`에 `outline` prop을 추가하는 방식으로 해결. (2) 서비스 관리: 토글 버튼 색, 가격 표시/저장 분리, "직접 입력" 소요시간 칩, 오너/고객용 칩 가격 노출 차등, 오류 문구 오분류(지속 상태를 일시 오류로 표현하던 문제) 발견·교체 제안. (3) 백로그 8번 전체 IA: 하단 탭 5개(홈/캘린더/고객/알림/설정) 구조를 신설하고 `docs/design-system.md`에 "5. 네비게이션 패턴" 섹션 추가, 홈 대시보드·설정 메뉴·문자 자동발송 설정(백로그 10번) 와이어프레임까지 선제 설계.
- 관련 파일: `outbox/design-notification-inbox-2026-07-31.md`, `outbox/design-service-catalog-2026-07-31.md`, `outbox/design-ia-navigation-2026-07-31.md`, `docs/design-system.md`

### 법무
- 상태: 신규 요청 미회신(2건 누적)
- 내용: `inbox/legal-request-2026-07-29.md`(직원 초대 개인정보)가 3일째, `inbox/legal-request-2026-07-31.md`(CRM 취합·재방문 분석)가 오늘 신규로 회신 대기 중입니다.

### 그 외 부서 (마케팅/재무/콘텐츠)
- 오늘 `docs/status/` 각 부서 파일에 기록된 활동 없음.

## 종합 의견
오늘의 핵심은 신규 기능이 아니라 **실 서비스가 지금 이 순간 정상 동작하지 않는다는 사실이 확정**된 것입니다. 4일간 "미검증"으로 누적되던 리스크가 오늘 "그대로면 실패"로 구체화됐고, 이는 개발 부서 권한 밖(서비스 롤 키/대시보드 접근 필요)이라 사람의 개입 없이는 해소되지 않습니다. 법무 회신도 2건(직원 초대, CRM)으로 늘어 신규 화면 2개(`StaffManagementScreen` 계열, `CustomerManagementScreen`)가 계속 프로덕션 공개 보류 상태입니다. 반면 디자인 부서는 백로그 8번(하단 탭 내비게이션)까지 선제 설계를 마쳐 신규 기능 파이프라인 자체는 막히지 않았습니다. 내일은 신규 기능 착수보다 위 DB 블로커 해소(사람 개입)와 법무 회신을 최우선으로 권장하며, 상세 제안은 `topic/next-feature-suggestion.md` 참고.
