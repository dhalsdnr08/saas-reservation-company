# 제품 스펙 (전체 부서 공통 참고 문서)

## 제품
다중 업종 예약 관리 SaaS 플랫폼. 골프레슨, 피부관리, 눈썹스튜디오 등 소규모 업종 사업자를 대상으로 한 예약/일정 관리 앱. 사장님용 관리 화면과 고객용 예약 화면을 모두 제공하며, 직원이 있는 샵은 직원 배정·팀 스케줄 공유까지 지원한다.

## 기술 스택
- 프론트엔드: Expo (React Native)
- 백엔드/DB: Supabase
- 상태관리: Zustand

## 핵심 설계 원칙
- **샵 ID 기반 멀티테넌시**: 처음부터 shop_id로 데이터 분리 설계 (나중에 리팩토링 비용 방지)
- **비동기 알림 큐**: 예약 확정/변경 알림은 동기 처리하지 않고 큐 기반으로 처리
- **개인정보 수집 화면엔 반드시 동의 체크박스**: 고객/샵 운영자의 개인정보를 입력받는 화면에는 수집·이용 동의 절차를 반드시 포함한다 (docs/legal/consent-templates.md 참고).
- 이 세 가지는 타협하지 않는 원칙입니다. 개발 부서는 기능 구현 시 항상 이 원칙들을 지켜야 합니다.

## 사용자/역할 구조
샵 하나에 세 종류의 사용자가 있을 수 있다:

| 역할 | 계정 | 권한 |
|---|---|---|
| 오너(사장님) | 로그인 필요 | 팀 전체 캘린더, 모든 예약 생성/수정/취소, 직원 관리, **매출/정산 데이터 조회** |
| 직원 | 로그인 필요 (오너가 초대해서 생성) | 팀 전체 캘린더 **조회**(공유), 본인 담당 예약 생성/수정/취소, 매출/정산 **접근 불가** |
| 고객 | 로그인 필요 (본인 예약만) | 샵 탐색, 예약 신청/변경/취소, 결제, 리뷰 작성 |

**권한 설계 원칙 (RLS로 강제)**
- 스케줄(캘린더)은 팀 내 공유: 직원도 다른 직원 예약을 볼 수 있어야 시간 충돌·대타 조율이 가능하다.
- 단, 예약 생성/수정은 본인 담당 건만 가능 (남의 예약을 함부로 못 건드림). 오너는 예외적으로 전체 가능.
- 매출/정산 데이터는 오너 전용으로 완전히 차단 — 직원 role로는 해당 테이블/컬럼 자체에 접근 불가하도록 RLS 설계.
- 직원 계정은 셀프 가입이 아니라 오너가 초대(이름+연락처로 생성 후 초대코드/링크 발급)하는 방식.

## 디자인 시스템
`docs/design-system.md`에 컬러/타이포/스페이싱/공통 컴포넌트 토큰이 정의되어 있다. 새 화면을 만들 때는 반드시 이 토큰(`app/theme/colors.ts`, `typography.ts`, `spacing.ts`)을 사용하고 하드코딩된 스타일 값을 쓰지 않는다. 앱 전체 정보구조(IA)는 하단 탭 내비게이션(홈/캘린더/고객/알림/설정) 5개로 재편 예정 — inbox/design-request-2026-07-30-ia.md 참고.

## 백로그 (초안 — 실제 우선순위는 topic/feature.md와 docs/status.md 흐름에 따라 조정)
1. 샵 등록/온보딩 플로우 — (완료)
2. 예약 캘린더 (오너/직원 공용 — 팀 전체 스케줄 뷰) — (완료)
3. 고객용 예약 신청 화면 — (완료)
4. 디자인 시스템 적용 리팩토링 — (완료)
5. 직원 관리 — (구현 완료, 미검증) 직원 초대/계정 생성(role: owner/staff), 예약에 담당 직원(staff_id) 배정, 같은 직원 시간 충돌 검사, 팀 캘린더 공유 RLS. "매출 데이터 오너 전용 차단 RLS"는 매출/정산 테이블 자체가 아직 없어 범위 밖(백로그 9번에서 다룰 것 — `is_shop_owner()` 헬퍼 함수를 그대로 재사용하면 됨)
6. 알림 큐 소비자 로직 + 인앱 알림함(NotificationInboxScreen) — (구현 완료, 미검증, 디자인 검토 대기중) claim/complete RPC 기반 소비자 로직. 실제 SMS/이메일/푸시 연동은 향후 채널 확장 시 소비자 쪽만 교체 (`supabase/migrations/0006_notification_queue_consumer.sql`)
7. **서비스/상품 등록** — (구현 완료, 미검증) shop별 services 테이블(name, price, duration_minutes, active) 생성 완료. 예약 캘린더·고객예약 화면의 서비스명 자유텍스트를 등록된 서비스 목록에서 선택하는 방식으로 변경 완료(선택 시 소요시간이 서비스에 종속). 결제 연동(11번) 전 선행 작업 완료.
8. **하단 탭 내비게이션 + 홈 화면(대시보드)** — (구현 완료, 미검증) `outbox/design-ia-navigation-2026-07-31.md` 설계대로 홈/캘린더/고객/알림/설정 5탭 구조로 전환. 기존 캘린더 헤더의 알림/서비스관리/고객/직원관리 버튼 4개를 각각 탭·설정 메뉴로 흡수. "고객" 탭은 신규 화면 대신 기존 `CustomerManagementScreen`(9번) 재사용. 탭바 아이콘은 `lucide-react-native` 대신 이모지로 대체(`inbox/design-request-2026-08-02.md`, 디자인 검토 대기). 문자 자동발송 설정(10번)은 진입점만 연결한 "준비 중" 스텁.
9. **고객 관리(CRM)** — (구현 완료, 미검증, 법무 검토 대기중) 신규 `customers` 테이블 없이 `reservations`를 전화번호(없으면 이름) 기준으로 클라이언트에서 그룹핑해 고객별 방문 이력/재방문 여부(취소 제외 2회 이상)를 보여줌(`CustomerManagementScreen`). 오너/직원 팀 공유.
10. 문자 자동발송 설정 — 예약 3일전/1일전/당일 타이밍 선택 + 문구 커스텀, 실제 발송 채널(카카오 알림톡/SMS) 연동 (6번 알림함의 후속)
11. **리뷰/평점** — (구현 완료, 미검증, 법무 검토 대기중) 고객용 `ReviewSubmitScreen`(`?review_token=...` 익명 링크, 별점 1~5 + 코멘트, 이미 작성됨/무효 링크 상태 분기)과 오너/직원용 `ReviewsScreen`(설정 > 리뷰 관리, 팀 공유 조회 + 오너 전용 답글)을 구현. "완료" 판정은 신규 컬럼 없이 `status='confirmed' AND end_at < now()`로 파생(CRM·SMS 설정과 동일 원칙). 리뷰 토큰 발급(`issue_shop_review_tokens`)은 SMS 리마인드(10번)와 동일하게 pg_cron이 없어 오너/직원 앱의 알림함 폴링에 편승 — 실제 고객에게 링크를 전달할 발송 채널 연동은 범위 밖(`supabase/migrations/0010_reviews.sql`).
12. **결제 연동** — (구현 완료 1차, 미검증, 디자인/법무 검토 대기중) 12-1) 고객 서비스 비용(일반 PG 연동): 고객용 예약 신청 4단계로 결제 단계 추가(`PaymentStep`), 금액은 `create_payment_intent` RPC가 `services.price`에서 직접 계산(클라이언트가 보낸 값 불신), 결제 성공/실패는 `get_payment_status` 폴링으로만 반영(클라이언트 단독 처리 금지). 결제 확정은 `process_payment_webhook`(anon/authenticated에 grant하지 않음 — service_role 전용) 하나뿐이며, `supabase/functions/pg-webhook`(HMAC 서명 검증 후 이 함수 호출)이 유일한 호출 경로. 12-2) 샵 구독료: `shop_subscriptions` 테이블(샵 생성 시 14일 체험 자동 부여) + 오너 전용 조회 화면(`SubscriptionScreen`), 웹 결제 딥링크로만 유도(앱 내 결제 UI 없음). 매출/정산 데이터(`payments`, `shop_subscriptions`) RLS는 오너 전용 select만 허용, 직원용 정책은 아예 두지 않음(`is_shop_owner`만 매칭). 포트원 V2(토스페이먼츠 테스트 채널) 연동 완료 — `app/lib/portone.ts`(`@portone/browser-sdk`)가 실제 결제창을 호출한다. 사업자등록/실계약 전 테스트 채널이라 E2E 플로우 검증용이며(2026-08-11 오민욱 지시), storeId/channelKey만 클라이언트에 두고 API Secret은 절대 클라이언트 번들에 넣지 않는다(`app/lib/portone.ts` 상단 주석 참고). `pg-webhook`의 서명 검증 로직은 2026-08-11 포트원 실제 웹훅 스킴(webhook-id/webhook-timestamp/webhook-signature)으로 재작성 완료됐고, **2026-08-20 확인 결과 Edge Function 자체는 배포된 것으로 보이나(15일간의 404가 401로 바뀜) 프로젝트 기본 JWT 검증이 이 함수에도 걸려 있어 apikey/Authorization 헤더가 없는 실제 포트원 웹훅 요청이 게이트웨이 단계에서 거부된다** — `verify_jwt` 비활성화(재배포 또는 대시보드 설정)와 포트원 "웹훅 테스트 발송" 최종 확인이 남아 있다(`supabase/migrations/0011_payments.sql`, `supabase/functions/pg-webhook`, `docs/status/dev.md` 2026-08-20 기록, `topic/next-feature-suggestion.md` 우선순위 1).
13. **관리자 대시보드** — (구현 완료, 미검증, 디자인 검토 대기중) `docs/prd/10-13-remaining-features.md` 4절 수용 기준대로 오너 전용 `AdminDashboardScreen`(설정 > 매출/정산) 구현. 기간(최근 7일/30일/직접 선택) 필터별 예약 건수/매출/취소율/재방문 고객 비율 요약 카드와 직원별 담당 예약 현황(매출 상세 제외)을 제공. 신규 테이블 없이 기존 `reservations`/`payments`/`staff`를 shop_id로 조회해 클라이언트에서 집계(CRM·홈 대시보드와 동일 원칙, 예약량이 늘면 RPC/집계 뷰 전환 필요). 매출/직원 데이터라 App.tsx가 role==='owner'일 때만 라우팅하고, payments/staff 테이블 RLS도 오너 전용이라 이중 차단됨.

## 디자인 안정화 단계 (백로그 14번, 신규 기능 추가 전 필수)
13개 기능 구현이 끝나면, 새 기능 추가보다 UI/UX 완성도를 우선 작업한다.
- 14-1. 배경/카드 대비 강화 (그림자 도입, inbox/design-request-2026-08-06-02.md) — (구현 완료, 미검증) `outbox/design-bg-contrast-2026-08-06.md` 스펙대로 `color.bg` 조정 + `shadow.card` 토큰 도입, 전체 화면 surface 카드에 적용 완료(neutralSurface 카드는 제외). 공용 `Card` 컴포넌트(`app/components/Card.tsx`)도 함께 추출.
- 14-2. 직원별 컬럼 캘린더로 전환 (inbox/design-request-2026-08-06-01.md) — (구현 완료, 미검증) 2026-08-07 `StaffColumnCalendar` 구현 완료. **2026-08-09 보강**: `outbox/design-calendar-daily-views-2026-08-09.md` 스펙대로 일별 뷰를 활성 직원 수에 따라 3종으로 분기(0~1명=신규 `TimelineReservationList`, 2명=기존 컬럼 그리드, 3명 이상=신규 단일 선택 필터칩 + 두 렌더러 스위칭)하도록 `ReservationCalendarScreen`을 확장. 타임라인 리스트는 요약 줄("오늘 N건 · 첫/마지막 예약")·카드 왼쪽 레일(점+세로선)·카드 사이 유휴시간 캡션을 추가하고, `ReservationRow`에 소요시간 칩("⏱ 1시간" 등, 신규 `formatDurationLabel`)과 `showStaffLine` prop(0~1명 모드에서만 담당자 줄 숨김)을 추가. 날짜 네비게이션도 화살표 스타일로 리스타일.
- 14-3. 아이콘 세트 전면 적용 (lucide-react-native, 탭바 포함) — (구현 완료, 미검증) `outbox/design-icon-set-2026-08-07.md` 레지스트리대로 신규 View 도형 5종(`app/components/icons.tsx`: `CustomerIcon`/`TeamIcon`/`ServiceIcon`/`PaymentIcon`/`NoDataIcon`)과 공용 `EmptyState` 컴포넌트(`app/components/EmptyState.tsx`)를 구현. 탭바 "고객" 아이콘을 기존 `☺` 글리프에서 `CustomerIcon` 도형으로 교체(2026-08-03 리뷰 권고 반영), 빈 상태 8곳(홈/알림함/고객/서비스/캘린더/직원관리/결제내역/관리자대시보드)에 모드 B(72px `neutralSurface` 원 + 28px `ink.400` 아이콘) 적용, `ReviewsScreen` 빈 상태 색 보정(`accentTint`/`accent` → `neutralSurface`/`ink.400`)도 함께 반영. `react-native-svg` 네이티브 링킹 블로커는 여전히 유효해 신규 네이티브 의존성 없이 View/Text 조합으로 구현(향후 `lucide-react-native` 도입 시 레지스트리의 lucide명으로 1:1 스왑 가능). **2026-08-09 정정 보강**: `outbox/design-settings-icons-2026-08-09.md`가 지적한 대로 이 문서는 `SettingsScreen` 메뉴 행 아이콘(모드 C, 원형 타일)을 애초에 다루지 않았던 영역이라 PR #52 변경사항과 충돌 없이(코드 확인 결과 `SettingsScreen`에 아이콘 자체가 없었음) 그대로 신규 추가. 모드 C 원형 타일(44px, 항목별 파스텔 틴트 `tileTint.*` 배경 + 20px 라인 아이콘)을 `SettingsIconTile` 컴포넌트로 신규 추출, 신규 View 도형 5종(`ShopInfoIcon`/`SmsIcon`/`SubscriptionIcon`/`SettingsDashboardIcon`/`VersionIcon`) + 기존 `TeamIcon`에 `filled` prop 추가(border-only 변형)로 설정 메뉴 9개 행에 적용. 프로필 카드(샵 이니셜 아바타 + 샵명 + 오너/직원 role 배지)도 함께 신규 추가 — 원안의 "이메일" 캡션 줄은 이 앱에 이메일 데이터 자체가 없어(익명 로그인, `shops`/`staff` 테이블에 email 컬럼 없음) 제외함(설계 전제 불일치, 디자인 부서 인지 필요).
- 14-4. 빈 상태 일러스트 확정 및 전 화면 적용 (inbox/design-request-2026-08-09.md 3절) — (설계 완료, 구현 완료) `outbox/design-emptystate-upgrade-2026-08-09.md` 스펙대로 `EmptyState`에 `size?: 'sm'|'lg'`/`ctaLabel?`/`onCtaPress?` prop 추가, 신규 140×140 View 전용 대형 일러스트 3종(`app/components/emptyIllustrations.tsx`: `CalendarEmptyIllustration`/`CustomersEmptyIllustration`/`NotificationsEmptyIllustration`, 본체 `ink.900` 라인 + 우하단/우상단 `accent` 포인트 배지)을 홈 대시보드·캘린더 일별(0~1명/필터칩 단일선택 케이스 포함)·고객 관리·알림함 4개 호출부에 `size="lg"`로 적용. `HomeDashboardScreen`은 기존 인라인 "+ 예약 등록" 버튼을 제거하고 `EmptyState`의 `ctaLabel`로 흡수·통합. `ReservationCalendarScreen`은 화면에 상시 노출된 "+ 새 예약" 버튼과 중복되므로 CTA 미적용, 타이틀은 선택된 날짜가 실제 오늘일 때만 "오늘은 예약이 없어요", 아니면 "이 날짜엔 예약이 없어요"로 분기(설계 문서 5절 "문구 정확도" 권고 채택).
- 14-5. 홈 화면 정보 밀도 개선 (이니셜 아바타, 이번 주 요약 카드) — (구현 완료, 미검증) `outbox/design-home-density-2026-08-08.md` 스펙대로 신규 `UpcomingReservationRow`(오늘 남은 예약 중 임박한 순 최대 3건, 32px 고객 이니셜 아바타 + 시각·서비스명 + 담당자 줄 + 상태 배지, 0건이면 섹션 숨김)와 `WeeklySummaryCard`(요일별 막대 그래프 + 오늘 막대 강조 + 신규고객/미확정 보조 텍스트)를 구현, 기존 3칸 `statsRow`/`StatCard`는 제거. 신규 공용 `CustomerAvatar` 컴포넌트(`StaffAvatar`를 본떠 이니셜+`ink.400` 고정색)도 함께 추출.
- 14-6. 전체 화면 실사용 QA (Mac 시뮬레이터로 화면별 직접 확인) — 이 항목 완료 전까지 15번 이후 신규 기능 백로그 추가 금지

## 15번 이후 백로그 (14-6 완료 전까지 원칙상 금지 — 아래는 개별 예외)

- 15. 월별 캘린더 뷰 — **(2026-08-09 오민욱 예외 승인)** 위 14-6 "완료 전까지 15번 이후 신규 기능 백로그 추가 금지" 원칙에 대해, 오민욱님이 **이 항목 하나만** 명시적으로 예외 처리하기로 결정했습니다. 이 예외는 이 항목 한정이며 원칙 자체를 폐기하는 것이 아닙니다 — 다른 15번 이후 후보(있다면)에는 여전히 14-6 완료가 선행돼야 합니다. 원래 2026-08-09 첫 기록에서는 번호 없는 후보 메모로만 남겼으나(당시 원칙 유지), 같은 날 이 예외 승인으로 정식 15번 백로그로 편입합니다. 요일별 상태 도트 히트맵 + 날짜 탭 시 하루 예약 요약 팝업, 원본 프로토타입은 `outbox/design-calendar-daily-views-2026-08-09.md` 9절(스크린샷 `inbox/assets/2026-08-09-calendar-monthly-PROPOSAL.png`·`-popup-PROPOSAL.png`). 정식 설계 문서: `outbox/design-calendar-monthly-view-2026-08-09.md`. 날짜 범위로 엄격히 제한된 클라이언트 집계(기존 `reservations_shop_id_start_at_idx` 인덱스 재사용)로 성능 문제를 해결하고, RPC 전환이 필요해지는 구체적 임계값(월 300~500건)을 명시함. — **(구현 완료, 미검증)** `ReservationCalendarScreen`에 "일별/월별" 세그먼트 토글(로컬 state `viewMode`, 기본 `'day'`) 추가. 월별 뷰: `‹ 이전달 · YYYY년 M월 · 다음달 ›` 네비게이션(일별과 동일한 화살표 스타일 재사용) + 신규 `MonthCalendarGrid`(7열 월요일 시작, 이전/다음달 필러 day는 회색·비탭·dot 없음, 오늘 셀은 `ink.900` 1.5px 테두리, 셀당 최대 3 dot(대기=`accent`/확정=`success`/취소=`ink.400`, start_at 오름차순) + 4건째부터 "+N", 하단 범례). 날짜 탭 → 신규 `MonthDayPopup`(이 프로젝트 최초의 오버레이 컴포넌트, RN `Modal` 기반 — `docs/design-system.md` 4-6절 "인라인 확장" 원칙의 명시적 예외, 설계 문서 5-1절 승인) — 반투명 배경(월 그리드 dimmed 유지) + 하단 슬라이드 카드, 헤더(날짜+×), 요약 줄, 신규 경량 `ReservationPreviewRow`(액션 버튼 없이 `ReservationRow` 스타일 토큰만 재사용, 고객 아바타는 스크린샷의 다색 배열 대신 기존 `CustomerAvatar` 중립 고정색 재사용 — 6절 의도적 이탈) 목록, 하단 고정 "일별 상세보기 ›" 버튼(눌러야만 `selectedDate` 갱신 + `viewMode='day'` 전환, 확정/취소 등 실제 액션은 팝업에서 불가). 신규 `useMonthlyCalendarStore`: 월 그리드 쿼리는 `select('id,start_at,status')` + `start_at` 범위를 정확히 그 달로 제한(7절 성능 설계 그대로, 필러 day는 조회 자체를 하지 않음), 팝업은 별도 단일 날짜 조회(day 스토어의 `selectedDate`와 독립, 팝업만 열어보고 닫아도 일별 뷰에 부작용 없음), 이전/다음 달 이동은 매번 재조회하되 같은 달로 복귀 시(뷰 전환만으로는) 재조회 스킵(`loadedMonthKey` 캐시).

이 문서는 프로젝트 방향이 바뀌면 직접 수정해서 사용하세요. 모든 부서가 작업 전 이 파일을 참고합니다.