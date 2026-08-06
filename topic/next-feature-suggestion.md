# 다음 기능 제안 (운영 부서 작성 - 2026-08-06 기준, 내일 작업용)

## 우선순위 1: 백로그 14-2 "직원별 컬럼 캘린더" 구현
백로그 1~13번이 모두 구현 완료되어, 이제 `docs/product-spec.md`의 "디자인 안정화 단계(14번)"가 유일하게 남은 작업입니다. 오늘 디자인 설계가 완료된 항목 중 구현 준비가 된 것부터 진행하세요.
- 설계 문서: `outbox/design-staff-column-calendar-2026-08-06.md` (+ `.svg`)
- 활성 직원 0~1명은 기존 단일 리스트 유지, 2명 이상은 `ReservationCalendarScreen`을 컬럼 그리드로 분기. 신규 캘린더/제스처 라이브러리 없이 RN 코어 컴포넌트만 사용(가로 ScrollView > 세로 ScrollView(stickyHeaderIndices) > 시간 행 구조).
- 아바타 색은 기존 `color.staff.1~5` 토큰과 `staffOptions` 순서를 그대로 재사용(신규 예약 폼 칩과 색이 어긋나지 않게).
- 상세 정보는 바텀시트 대신 그리드 아래 인라인 확장(기존 `ReservationRow` 재사용) — `docs/design-system.md` 4-8절 "컬럼형 스케줄 그리드" 참고.

## 우선순위 2: 백로그 14-1 "배경/카드 대비 강화" 구현
- 설계 문서: `outbox/design-bg-contrast-2026-08-06.md`
- 신규 토큰 `shadow.card`(ink.900 기반 저채도 그림자)를 `app/theme/`에 추가하고 `surface` 카드에만 적용(`neutralSurface` 카드는 제외 — `AdminDashboardScreen`의 `metricsGrid`가 여기 해당해 대상 아님).
- 이 기회에 디자인이 권장한 공용 `Card` 컴포넌트 추출을 함께 검토(현재 화면별 StyleSheet가 각각 카드 스타일을 중복 정의 중).
- `docs/design-system.md` 4-3절(카드)·1-5절(대비) 반영.

## 우선순위 3 (사람 개입 필요, 계속 이월): Supabase 실 DB 마이그레이션 4건 적용
개발 샌드박스 권한으로는 해소 불가한 블로커입니다. 0009→0010→0011→0012 순서로 Supabase 대시보드 SQL Editor에서 적용 필요(`supabase/README.md` 참고). 0011은 Edge Function `pg-webhook` 배포·`PG_WEBHOOK_SECRET` 설정·PG 웹훅 URL 등록도 추가로 필요합니다. 적용 후 개발 부서의 재검증을 권장합니다.

## 우선순위 4 (사람 개입 필요, 계속 이월): PG(결제대행사) 선정
백로그 12번은 1차 구현이 끝났으나 실제 PG 사업자가 미정이라 `app/lib/mockPg.ts`가 자리표시자를 씁니다. 계약 시점에 통신판매업 신고 대상 여부를 법무가 별도 확인하도록 권고돼 있습니다(`outbox/legal-note-2026-08-05.md` 8절).

## 참고
- 백로그 1~13번 전체 구현 완료. 남은 것은 14번(디자인 안정화) 뿐이며, 14-6(전체 화면 실사용 QA) 완료 전까지 15번 이후 신규 기능 백로그 추가는 금지되어 있습니다(`docs/product-spec.md` 원칙).
- 14-3(아이콘 세트 전면 적용)·14-4(빈 상태 일러스트)·14-5(홈 정보 밀도)는 아직 디자인 설계도 없는 상태입니다 — 14-1·14-2 구현 이후 디자인 부서가 순서대로 설계를 진행할 것으로 예상됩니다.
- inbox는 오늘(08-06) 완전히 소진됐습니다 — 디자인·법무 요청 누적 미회신 없음.
- 제품 원칙(비타협): shop_id 기반 멀티테넌시, 알림 비동기 큐 처리, 개인정보 수집 화면 동의 체크박스, 결제 관련 기능은 클라이언트 단독 처리 금지(웹훅 서버 검증 필수) — 모든 기능이 이 원칙을 따를 것.
- 근거: `docs/product-spec.md` 백로그, `docs/status/dev.md`·`docs/status/design.md` 2026-08-06 기록(최신), `outbox/daily-report-2026-08-06.md`.
