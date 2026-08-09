# 빈 상태(Empty State) 대형 일러스트 3케이스 설계 (2026-08-09)

원본(source of truth): `inbox/design-request-2026-08-09.md` 3절, 스크린샷 `inbox/assets/2026-08-09-empty-states.png`.
관련 기존 설계·구현: `outbox/design-icon-set-2026-08-07.md` 5·6절, `docs/design-system.md` 4-9절, `app/components/EmptyState.tsx`(기존 구현, 오늘 08-09 `feat(2026-08-09): 백로그 14-3 아이콘 세트 전면 적용 구현`에서 8곳에 적용됨).

## 0. 14-4 게이트를 이번 건에는 적용하지 않는 이유

`outbox/design-icon-set-2026-08-07.md`가 "14-4(빈 상태 일러스트)는 14-3 구현 완료 후 순서대로 설계"라는 조건을 못박아뒀고, 오늘 아침 `docs/status/design.md` 첫 기록에서 그 조건 미충족(14-3 미구현)을 이유로 14-4 설계를 보류했습니다. 이번 요청은 그 사이 (a) 14-3이 오늘 실제로 구현 완료됐고(`docs/status/dev.md` 2026-08-09), (b) 무엇보다 요청자가 이미 완성된 디자인을 스크린샷으로 전달했기 때문에, 게이트를 적용하지 않고 그대로 설계를 진행합니다(요청 지시 4번).

## 1. 대상 3케이스 — 기존 `EmptyState` 사용 8곳 중 4개 호출부를 업그레이드

| 케이스 | 아이콘 id(기존 유지) | 적용 화면 | CTA |
|---|---|---|---|
| 오늘 예약 없음 | `calendar` | `HomeDashboardScreen` | "+ 예약 등록" |
| 오늘 예약 없음(톤 통일) | `calendar` | `ReservationCalendarScreen`(일별, 0~1명/3명이상-1명선택 케이스) | 없음(4절) |
| 등록된 고객 없음 | `customer` | `CustomerManagementScreen` | 없음 |
| 새로운 알림 없음 | `notification` | `NotificationInboxScreen` | 없음 |

나머지 4곳(`team`/`service`/`payment`/`no-data`/`rating`/`broken-link` — 정확히는 6개 아이콘 id, 화면 기준 4곳)은 이번 요청 범위 밖이라 기존 72px 원 + 28px 아이콘(모드 B, 소형) 그대로 유지합니다.

## 2. 컴포넌트 변경 — `EmptyState`에 `size`/`ctaLabel`/`onCtaPress` 추가

기존(4-9절, 2026-08-07 정의 · 08-09 구현): 크기 고정 72px 원 + 28px 아이콘, CTA 없음, 8곳 모두 동일 취급.

신규 props(요청서 코드 스니펫 그대로 채택):

```
<EmptyState
  illustration="calendar" | "customers" | "bell"   // 기존 icon prop 재사용(이름은 기존 id 유지: calendar/customer/notification)
  title="오늘은 예약이 없어요"
  description="새 예약을 등록하고 하루를 시작해보세요"   // 기존 subtitle prop 재사용
  ctaLabel="+ 예약 등록"   // 선택값, 없으면 CTA 버튼 자체를 렌더링하지 않음
  onCtaPress={...}
  size="lg"                // 신규, 기본값 'sm'(기존 동작 그대로)
/>
```

- `size?: 'sm' | 'lg'` — 기본 `'sm'`이라 이번에 다루지 않는 나머지 사용처는 코드 변경 없이 그대로 동작.
- `ctaLabel?: string`, `onCtaPress?: () => void` — 둘 다 없으면 버튼을 렌더링하지 않음.

### 2-1. `size="lg"` 렌더 규칙

- 72px 원형 배경 컨테이너를 없애고, 3절의 신규 일러스트 컴포넌트를 화면 가로폭의 40~50%(대략 140~160px, 375px 기준 폭 기준)로 직접 렌더링합니다.
- 타이틀/서브텍스트 폰트 규칙은 기존과 동일하게 유지하되, 일러스트-타이틀 간격을 `spacing.lg`로 소형 버전보다 조금 넓힙니다.
- CTA가 있으면 서브텍스트 아래 `spacing.lg` 간격으로 기존 Primary 버튼 스타일(4-1절) 그대로 사용 — 신규 버튼 스타일 없음.

### 2-2. `HomeDashboardScreen` 마이그레이션

08-09 구현 기록의 "`HomeDashboardScreen`은 기존 인라인 등록 버튼 유지, 정렬만 맞춤" 처리를 이번에 대체합니다 — 화면에 별도로 떠 있던 "+ 예약 등록" 버튼을 제거하고 `EmptyState`의 `ctaLabel="+ 예약 등록"` prop으로 흡수·통합합니다. 버튼이 두 군데(화면 자체 + `EmptyState` 내부)로 중복되지 않도록 화면 쪽 별도 버튼 JSX를 정리해주세요.

### 2-3. `ReservationCalendarScreen`은 CTA를 넣지 않는 이유

이 화면은 하단에 항상 떠 있는 "+ 새 예약" 버튼(폼 토글)이 이미 있어, `EmptyState` 안에 CTA를 또 넣으면 같은 화면에 등록 버튼이 2개가 됩니다. 기존 4-9절 원칙("대부분 화면 헤더에 이미 + 추가 버튼이 상시 노출돼 있어 중복이 됨")과 동일한 논리로 CTA를 적용하지 않습니다.

## 3. 신규 대형 일러스트 3종 — View 전용, 신규 네이티브 의존성 없음

공통 규칙(요청서의 "단색 라인 드로잉(잉크네이비/코럴 톤 하나만)" 문구 해석): 스크린샷 3장 모두 본체는 `ink.900` 라인(1.5~2px, 채우기 없음 — 기존 `ServiceIcon`/`PaymentIcon`과 동일한 border-only 기법)이고, 우하단(또는 우상단)에 `accent`(코럴) 색 작은 배지 원 하나만 채워져 있습니다. "톤 하나만"은 본체에 유채색을 안 쓰고 `accent`는 포인트 배지 하나에만 절제해서 쓴다는 뜻으로 해석했습니다 — 기존 "accent는 넓은 면적 대신 포인트로만" 원칙(5-1절 탭바 인디케이터와 동일한 논리)과 일치해서 자연스러운 해석이라고 판단했습니다.

### 3-1. `CalendarEmptyIllustration` — "오늘 예약이 없어요" (홈/캘린더 공용)

- 140×140 박스. 캘린더 몸체: border-only 둥근 사각형(radius 12), 상단에 짧은 바인더 클립 2개(작은 세로 막대), 헤더 구분선 1px, 본문에 격자선을 옅게(`ink.400`, 더 연하게).
- 우하단에 `accent` 원(28px) + 흰색 시계 표시(원 + 바늘 2개, 라인).

### 3-2. `CustomersEmptyIllustration` — "아직 등록된 고객이 없어요"

- 140×140 박스. 겹친 원 2개(머리, border-only) + 아래 큰 반원(몸통, border-only) — 기존 `CustomerIcon`/`TeamIcon`의 실루엣 구조를 border-only·확대 버전으로 재사용.
- 우상단에 `accent` 원(28px) + 흰색 "+" 표시.
- **개발 참고(주의)**: 이 "+" 배지는 장식일 뿐 탭 가능한 버튼이 아닙니다 — 이 케이스는 요청서 표에서 CTA 없음이 명시돼 있습니다. "+"가 시각적으로 액션처럼 보여 사용자가 탭을 시도할 수 있다는 점은 알려진 트레이드오프로 남겨둡니다(요청서 스크린샷 원안 그대로 채택 — 변경 제안 아님, 실사용 QA(14-6) 단계에서 재확인 권장).

### 3-3. `NotificationsEmptyIllustration` — "새로운 알림이 없어요"

- 140×140 박스. 종 모양(border-only) + 아래 손잡이.
- 우하단에 `accent` 원(28px) + 흰색 체크 표시.

## 4. 캘린더 "이 날짜에 예약이 없습니다" 문구 통일

요청서 지시(63행)대로 `ReservationCalendarScreen`의 `EmptyState` 타이틀을 "이 날짜에 예약이 없습니다" → "오늘은 예약이 없어요"로 통일하고, 서브텍스트("새 예약을 등록하고 하루를 시작해보세요")를 추가, `icon="calendar"` `size="lg"` 적용합니다.

## 5. 개발 참고

- **문구 정확도**: `selectedDate`가 실제 오늘이 아닐 수도 있어 "오늘은 예약이 없어요"가 어색할 수 있습니다. 대안: `selectedDate === todayDateKey()`일 때만 "오늘은 예약이 없어요", 아니면 "이 날짜엔 예약이 없어요"로 분기(둘 다 요청서 톤 범위 안). 최종 판단은 개발 부서에 맡깁니다.
- `size` 기본값을 `'sm'`으로 둬서 이번에 다루지 않는 나머지 사용처(`team`/`service`/`payment`/`no-data`/`rating`/`broken-link`)는 코드 변경 없이 그대로 유지됩니다.
- CTA 버튼은 기존 Primary 버튼 스타일 그대로 재사용(신규 스타일 없음).
- 3절 일러스트 3종은 `app/components/icons.tsx`에 추가하거나(기존 파일 확장), 크기가 커서 별도 파일(`app/components/emptyIllustrations.tsx`)로 분리해도 무방 — 개발 판단에 맡김.

## 6. `docs/design-system.md` 반영

- 4-9절에 "`size='lg'` 대형 일러스트 + CTA" 서브섹션 추가, 8곳 적용표에 `size` 컬럼 추가.
