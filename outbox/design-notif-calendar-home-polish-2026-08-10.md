# 알림함/캘린더/홈 시각 개선 4건 설계 (백로그 14-2·14-3·8 위 소규모 개선)

- 날짜: 2026-08-10
- 작성: 디자인 부서
- 출처: `inbox/design-request-2026-08-10.md` (A-1/A-2/A-3/B, 피그마 AI 참고 시안 중 발췌)
- 전제 재확인: 참고 스크린샷의 다크 배경·데모 샵명·이메일은 전부 무시하고, 아래 전부 기존 `app/theme/colors.ts` 토큰(가능하면 신규 토큰 추가 없이 기존 값)으로만 구성했다.

---

## 0. 착수 전 발견 — A-1 "리뷰" 항목은 보류

요청서 A-1은 "리뷰: 옐로 톤 배경 + 별 아이콘"을 4종 중 하나로 넣어달라고 했지만, 코드/DB를 확인한 결과 **알림함에는 "리뷰" 이벤트 자체가 없다.**

- `app/types/notification.ts`의 `NotificationEventType`은 `reservation_created / reservation_confirmed / reservation_changed / reservation_cancelled / reminder_3d / reminder_1d / reminder_dayof` 7종뿐이다.
- DB 쪽도 동일 — `notification_queue.event_type` 체크 제약(`0002_create_reservations.sql`, `0009_sms_notification_settings.sql`)에 `review` 계열 값이 없고, 리뷰를 큐에 적재하는 트리거도 없다. 리뷰(`ReviewsScreen`, 0010/0012 마이그레이션)는 알림 시스템과 아예 연동돼 있지 않다.

즉 참고 스크린샷의 "리뷰 알림"은 이 앱에 존재하지 않는 데이터를 그린 것이다. 아이콘 색만 먼저 정해봐야 붙일 자리가 없으므로 **이 소절은 이번 작업 범위에서 제외**한다. 리뷰를 인앱 알림함에 띄우려면 신규 이벤트 타입 추가 + DB 트리거 신설이 필요한 별도 기능이라 14-6(QA) 원칙상으로도 지금 새로 벌릴 단계가 아니다 — 원하면 향후 별도 요청서로 다시 열어달라고 개발 부서에 전달 권장.

나머지 A-1(신규예약/취소/리마인드), A-2, A-3, B는 아래에서 전부 답한다.

---

## 1. A-1. 알림함 — 이벤트 유형별 컬러 아이콘

### 1-1. 취소 아이콘 색 판단 — 요청서 질문에 대한 답: **중립 톤으로 조정한다 (danger 아님)**

`docs/design-system.md` 1-1절 "빨강(danger)은 비즈니스 상태에 쓰지 않는다" 원칙과 이미 확정된 결정(`outbox/design-reservation-calendar-2026-07-29.md`, `statusColors.cancelled` = `neutralSurface`/`ink.400`)에 그대로 따라 판단한다. 예약 취소는 오너 입장에서 "실패"가 아니라 "정상적으로 종료된 흐름"이므로, 이 알림 행도 같은 이벤트를 다루는 `NotificationInboxScreen`의 기존 `StatusBadge`(`NOTIFICATION_EVENT_TONE.reservation_cancelled = 'cancelled'` → 이미 중립)와 같은 행 안에서 아이콘만 빨간 경고 톤이면, **같은 줄 안에서 배지는 "중립"이라 하고 아이콘은 "위험"이라고 서로 다른 말을 하는 모순**이 생긴다. 그래서:

- 배경/아이콘 색: `neutralSurface` / `ink.400` (신규 토큰 없음)
- 아이콘 모양도 요청서 원안의 "경고" 삼각형 대신 **중립적인 X(취소) 모양**으로 바꾼다 — 색은 중립인데 모양이 경고 삼각형이면 형태 자체가 다시 "위험"을 신호하게 되어 색 조정의 의미가 없어지기 때문(1-4절 스펙 참고).

### 1-2. 최종 매핑 — 전부 기존 토큰 재사용, 신규 색 토큰 0개

| 이벤트 | 배경 | 아이콘 색 | 아이콘 | 근거 |
|---|---|---|---|---|
| `reservation_created` (신규 예약) | `tileTint.blueBg` | `tileTint.blue` | 캘린더 (기존 글리프 `▦` 재사용) | 요청서 원안 그대로, 신규 색 불필요 |
| `reservation_cancelled` (취소) | `neutralSurface` | `ink.400` | **신규** X(취소) 도형 — 1-4절 | 1-1절 판단 |
| `reminder_3d` / `reminder_1d` / `reminder_dayof` (리마인드) | `tileTint.violetBg` | `tileTint.violet` | **신규** 종 도형 — 1-4절 | 요청서 원안 그대로 |

`tileTint.blue`/`tileTint.violet`는 지금 `docs/design-system.md` 1-6절에 "설정 메뉴 행 아이콘 전용"으로 범위가 좁혀 문서화돼 있다. 이번 건으로 알림함까지 쓰임이 넓어지므로, 구현 시 `app/theme/colors.ts`의 `tileTint` 주석과 `docs/design-system.md` 1-6절 표 제목을 "설정 메뉴 행 아이콘 전용" → "설정 메뉴 행 + 알림함 이벤트 아이콘 전용" 정도로 함께 갱신해달라(문서-코드 불일치 방지, 색상 값 변경은 없음).

**참고(선택 보완, 이번 요청 범위 밖)**: 나머지 두 이벤트(`reservation_confirmed`, `reservation_changed`)까지 원 아이콘을 넣으면 알림함 리스트에서 일부 행만 원이 있고 일부는 없어 왼쪽 정렬이 들쭉날쭉해진다. 넣는다면 이미 있는 톤을 그대로 재사용하면 된다 — `reservation_confirmed`는 `successTint`/`success`(체크 아이콘, 기존 글리프 `✓`), `reservation_changed`는 `accentTint`/`accent`(변경 아이콘, 신규 화살표 도형 또는 기존 글리프 `⇄`). 이번 요청서에 없는 항목이라 필수는 아니지만, 하려면 이 표까지 같이 적용해야 리스트가 고르게 보인다는 점만 남겨둔다.

### 1-3. 레이아웃

`NotificationRow`(`app/screens/NotificationInboxScreen.tsx`)의 `rowHeader`(현재: 배지 + 시간, `justify-content: space-between`) 왼쪽에 원형 아이콘을 추가한다.

```
┌───────────────────────────────────────────┐
│ (●) [배지 신규예약]              8월 10일 14:20 │   ← rowHeader, 아이콘은 배지 왼쪽
│  32px  김민지 · 커트                          │
│        14:00 예약이 접수됐어요.                │
└───────────────────────────────────────────┘
```

- 원 크기 32px (모드 C의 44px보다 작게 — 리스트 행 안이라 더 컴팩트해야 함), 아이콘 16px.
- `rowHeader`를 `flexDirection: row, alignItems: center`로 유지하고 아이콘 원 → 배지 → (스페이서) → 시간 순으로 배치. 아이콘과 배지 사이 `spacing.xs`.
- 터치 타겟 걱정 없음 — 아이콘 자체가 탭 대상이 아니고 행 전체가 순수 표시용(`NotificationRow`는 현재도 `Pressable`이 아님).

### 1-4. 신규 아이콘 2종 상세 스펙 (`app/components/icons.tsx` 기존 View 도형 패턴 그대로)

기존 `icons.tsx`는 전부 22×22 box 기준 좌표를 `size/22` 배율로 스케일한다. 신규 2종도 동일 규칙.

**`ReminderBellIcon`** — 종 몸체(테두리만) + 하단 손잡이(채움 작은 원), `SmsIcon` 말풍선과 같은 "몸체 border-only + 포인트 요소 채움" 절충을 그대로 따른다.

```tsx
// 종 몸체: 폭 14, 상단이 좁고 하단이 넓은 사다리꼴 느낌을 사각형+둥근 상단으로 단순화
<View style={{ position: 'absolute', top: 2*s, left: 4*s, width: 14*s, height: 12*s,
  borderTopLeftRadius: 7*s, borderTopRightRadius: 7*s, borderBottomLeftRadius: 2*s, borderBottomRightRadius: 2*s,
  borderWidth: Math.max(1, 1.5*s), borderColor: color }} />
// 종 꼭대기 손잡이: 작은 채움 원
<View style={{ position: 'absolute', top: 0, left: 9.5*s, width: 3*s, height: 3*s, borderRadius: 1.5*s, backgroundColor: color }} />
// 종 하단 가로 바(타종 부분): 채움 사각 바
<View style={{ position: 'absolute', top: 14*s, left: 3*s, width: 16*s, height: 1.5*s, borderRadius: 1*s, backgroundColor: color }} />
// 추(clapper): 작은 채움 원, 하단 중앙
<View style={{ position: 'absolute', top: 16*s, left: 9.5*s, width: 3*s, height: 3*s, borderRadius: 1.5*s, backgroundColor: color }} />
```

**`CancelledEventIcon`** — 원(테두리만) + 대각선 하나(45도 회전한 채움 바). "위험"이 아니라 "무효/중단"을 담백하게 표현.

```tsx
<View style={{ position: 'absolute', top: 2*s, left: 2*s, width: 18*s, height: 18*s, borderRadius: 9*s,
  borderWidth: Math.max(1, 1.5*s), borderColor: color }} />
<View style={{ position: 'absolute', top: 10.25*s, left: 3*s, width: 16*s, height: Math.max(1, 1.5*s),
  backgroundColor: color, transform: [{ rotate: '45deg' }] }} />
```

두 아이콘 모두 `docs/design-system.md` 6-2절 레지스트리에 `reminder`/`cancelled-event` id로 추가하고, `향후 lucide명`은 각각 `bell`/`ban`으로 병기해달라(6절 lucide 전환 시 그대로 스왑 가능하도록, 기존 관례).

---

## 2. A-2. 캘린더 — 직원 필터칩 컬러 점: **이미 충족됨, 추가 작업 불필요**

`ReservationCalendarScreen`의 3명 이상 필터칩(`staff-filter-chip-*`)을 코드로 확인하니, 각 직원 칩은 이미 이름 앞에 `StaffAvatar`(`getStaffColor(index)` 배경 + 흰 이니셜, 14px)를 렌더링하고 있다(`ReservationCalendarScreen.tsx` `filterChipWithAvatar`). 요청서가 원하는 "이름 앞 컬러 점 + `getStaffColor` 재사용"을 정확히 이미 만족한다 — 참고 스크린샷의 "단순 점"보다 정보량이 더 많은(이니셜까지 보이는) 버전이 이미 배포돼 있는 상태다.

점만 남기고 이니셜을 빼는 건 오히려 정보 손실이라 권장하지 않는다. **이 항목은 코드 변경 없이 종료.** (선택된 칩 배경이 `ink.900`으로 바뀔 때 아바타 색 대비가 떨어지는 조합이 있는지도 `colors.staff` 5색 vs `#1B1F3B` 대비를 확인했고, 5색 모두 어두운 배경 위에서도 아바타 원 자체가 흰 이니셜을 담고 있어 식별에 문제없다.)

---

## 3. A-3. 예약 카드 — 왼쪽 컬러 레일

`ReservationRow.tsx`(`row` 스타일) 한 곳만 고치면 `TimelineReservationList`와 `StaffColumnCalendar` 아래 펼쳐지는 선택 상세 카드 양쪽에 모두 적용된다 — `staffColor.ts` 주석이 이미 명시한 "세 곳이 각자 계산하면 어긋난다"는 원칙 그대로, 새 시각 요소도 컴포넌트 하나에만 추가한다.

- `row` 컨테이너에 `borderLeftWidth: 4`, `borderLeftColor`를 추가한다. 색은 컴포넌트가 이미 계산해둔 `staffIndex`를 그대로 쓴다 — 새 prop 불필요.
  - `staffIndex >= 0` (활성 직원에게 배정됨): `getStaffColor(staffIndex)`
  - 그 외(미배정, 또는 해제된 직원 담당 — `staffIndex === -1`): `colors.ink400` (요청서 원안 그대로)
- 카드 모서리가 `radius.lg`로 둥글기 때문에 `borderTopLeftRadius`/`borderBottomLeftRadius`도 레일 자체 곡률을 살리려면 카드 전체 `borderRadius`와 별개로 신경 쓸 필요 없음 — RN에서 `borderLeftWidth`+`borderRadius` 조합은 자동으로 좌상/좌하 모서리를 따라 둥글게 잘리므로 추가 처리 불필요.
- **`TimelineReservationList`의 기존 좌측 타임라인(점+세로선, `railColumn`/`railDot`)과 겹치지 않는지 확인함** — 그 레일은 카드 *바깥* 왼쪽에 있는 별도 컬럼(시간 흐름을 나타내는 중립 `ink.900` 점)이고, 이번 A-3 레일은 카드 테두리 자체(담당자 색)라 시각적으로 분리돼 있다. 두 레일이 나란히 있어도 "바깥 = 시간 순서(중립)", "안쪽 = 담당자(색상)"로 의미가 다르게 읽혀 혼동 위험은 낮다고 판단했다.
- `showStaffLine={false}`로 호출되는 곳(0~1명 타임라인)도 레일은 그대로 켜둔다 — 활성 직원이 1명이면 카드 전체가 항상 같은 색이 되어 "그 직원 담당"이라는 정보 가치는 낮지만, 활성 직원이 0명(미배정만 있는 샵)일 때는 항상 중립 레일이라 이상해 보이지 않고, 조건부로 껐다 켰다 하는 것보다 컴포넌트 하나가 항상 같은 규칙을 따르는 편이 유지보수상 더 단순하다.

---

## 4. B. 홈 화면 — "매출 확인" 빠른 진입점

### 4-1. 배치

`HomeDashboardScreen`의 `actionsRow`(현재: `+ 새 예약` → `+ 서비스 등록`(오너) → `직원 초대`(오너))에서 `+ 새 예약` 바로 다음, `+ 서비스 등록` 앞에 삽입한다.

```
[+ 새 예약]  [매출 확인]  [+ 서비스 등록]  [직원 초대]
  주 액션      보조·오너전용    보조·오너전용    보조·오너전용
```

- 라벨: "매출 확인"
- 아이콘: `SettingsDashboardIcon`(`app/components/icons.tsx`, 2×2 그리드 도형) — 설정 메뉴의 관리자 대시보드 진입점과 동일한 것 재사용(요청서 그대로).
- 스타일: 기존 `actionButton`(테두리만, `border` 1px + `surface` 배경) 그대로 재사용 — 신규 스타일 불필요.
- `role === 'owner'`일 때만 렌더링 — 기존 `+ 서비스 등록`/`직원 초대`와 동일한 조건문 재사용(새 로직 아님).
- 탭 동작: 설정 메뉴를 거치지 않고 `AdminDashboardScreen`으로 바로 이동. `App.tsx`에 `goToServices`/`goToInviteStaff`와 같은 패턴으로 `goToAdminDashboard = () => { setSettingsSubView('dashboard'); setMainTab('settings'); }`를 추가하고 `HomeDashboardScreen`에 `onGoToAdminDashboard` prop으로 내려준다. `settingsSubView === 'dashboard' && currentRole === 'owner'`일 때만 실제 화면을 렌더링하는 기존 라우팅 가드(`App.tsx`)는 이미 있으므로 그대로 재사용된다 — 직원 계정이 어떤 경로로든 이 상태에 도달해도 화면은 비어 보인다는 기존 원칙 그대로 유지.

### 4-2. (선택 보완, 이번 요청 범위 밖) "+ 새 예약" 주 액션 스타일 승격

요청서 문구가 "`+ 새 예약`이 주 액션"이라고 전제하지만, 코드를 보면 현재 `actionsRow`의 버튼 4개(`+ 새 예약`/`매출 확인`/`+ 서비스 등록`/`직원 초대`)가 전부 같은 테두리형 스타일이라 실제로는 주/보조 구분이 시각적으로 없다. 같은 "+ 새 예약" 액션이 `ReservationCalendarScreen`에서는 이미 채움 스타일(`addButton`, `ink.900` 배경 + `surface` 텍스트)을 쓰고 있으니, 홈 화면에서도 같은 액션은 같은 무게로 보이도록 `actionButton` 대신 `addButton`과 동일한 채움 스타일로 바꾸는 걸 권장한다. 다만 이건 요청서에 없던 항목이라 **필수는 아니고**, 안 해도 "매출 확인"을 보조 스타일로 추가하는 데는 지장 없다 — 다른 화면에서 이미 검증된 스타일을 그대로 가져오는 것뿐이라 리스크는 낮다고만 남겨둔다.

---

## 5. 상태별 분기 요약

| 항목 | 결정 |
|---|---|
| A-1 리뷰 알림 아이콘 | **보류** — `NotificationEventType`/DB에 리뷰 이벤트 자체가 없음 |
| A-1 취소 아이콘 색 | `danger` 대신 중립(`neutralSurface`/`ink.400`), 모양도 경고 삼각형 대신 X로 조정 |
| A-1 신규예약/리마인드 아이콘 | `tileTint.blue`/`tileTint.violet` 재사용(신규 색 토큰 0개), 종/X는 신규 View 도형 |
| A-1 확정/변경 아이콘 | 범위 밖, 하려면 `success`/`accent` 재사용 권장(선택) |
| A-2 필터칩 컬러 점 | **이미 충족** — `StaffAvatar` 기존 구현이 요건을 만족, 변경 없음 |
| A-3 카드 왼쪽 레일 | `ReservationRow` 한 곳에 `borderLeftWidth: 4` 추가, `getStaffColor`/`ink.400` 재사용 |
| B 매출 확인 버튼 | `actionsRow`에 오너 전용 보조 버튼 추가, `SettingsDashboardIcon` 재사용, 신규 네비게이션 함수 1개(`goToAdminDashboard`) |
| B "+ 새 예약" 승격 | 범위 밖 선택 보완 — 다른 화면의 기존 채움 스타일 재사용 권장 |

## 6. 구현 체크리스트 (개발 부서 참고)

- `app/components/icons.tsx`: `ReminderBellIcon`, `CancelledEventIcon` 신규 추가 (1-4절 스펙)
- `app/screens/NotificationInboxScreen.tsx`: `NotificationRow`에 이벤트별 원형 아이콘 추가 (1-3절), 매핑 상수는 `notificationMessage.ts` 옆에 `NOTIFICATION_EVENT_ICON_TONE` 형태로 신설 권장
- `app/theme/colors.ts` / `docs/design-system.md` 1-6절: `tileTint` 주석·표 제목을 "설정 메뉴 + 알림함" 범위로 갱신 (색 값 변경 없음)
- `app/components/ReservationRow.tsx`: `row` 스타일에 `borderLeftWidth`/`borderLeftColor` 추가 (3절)
- `app/screens/HomeDashboardScreen.tsx`: `actionsRow`에 오너 전용 "매출 확인" 버튼 추가 (4-1절)
- `app/App.tsx`: `goToAdminDashboard` 함수 추가, `HomeDashboardScreen`에 `onGoToAdminDashboard` prop 전달
- `docs/design-system.md` 6-2절 레지스트리에 `reminder`/`cancelled-event` id 추가

관련 파일: `inbox/done/design-request-2026-08-10.md`(예정), `outbox/design-icon-set-2026-08-07.md`(아이콘 스펙 표기 관례), `outbox/design-settings-icons-2026-08-09.md`(`tileTint` 정의), `outbox/design-staff-column-calendar-2026-08-06.md`(`getStaffColor` 단일 지점 원칙), `outbox/design-admin-dashboard-review-2026-08-06.md`(리뷰형 응답 포맷 선례).
