# 디자인 산출물 — 전체 디자인 시스템 수립
- 요청 파일: `inbox/design-request-2026-07-29.md`
- 대상 파일: `docs/design-system.md` (신규), 향후 `app/screens/ShopOnboardingScreen.tsx` / `ReservationCalendarScreen.tsx` / `CustomerReservationRequestScreen.tsx` 리팩토링 참고
- 작성일: 2026-07-29

---

## 0. 방향성 요약

요청서는 "3개 화면이 React Native 기본 스타일로만 되어 있어 출시 수준이 아니다"는 문제의식에서, 화면별 디자인이 아니라 **화면을 관통하는 시스템(컬러/타이포/스페이싱/컴포넌트/아이콘)을 먼저 정하고 문서화**해달라고 요청했습니다.

사실 이 팀은 이미 컬러 팔레트를 두 번 만든 적이 있습니다 — `outbox/design-shop-onboarding-2026-07-27.md`에서 처음 정의했고, `outbox/design-reservation-calendar-2026-07-29.md`에서 거의 같은 값을 다시 나열했습니다. 다만 두 문서 모두 "이번 화면 산출물"의 일부로만 존재해서, **한 곳에서 참조할 수 있는 정본(source of truth)이 없었고, 코드로도 옮겨진 적이 없습니다**(2026-07-28 status.md 기록: `app/lib/theme.ts`가 중복 제거 과정에서 삭제된 뒤 재생성되지 않음). 실제 화면 코드를 다시 확인한 결과 세 화면 모두 지금도 `#1a1a1a`, `#ccc`, `#999`, `#f1f1f1`, `#d32f2f` 같은 하드코딩된 값을 화면마다 따로 쓰고 있고, radius도 3/4/8/12/20/28px로 제각각입니다.

그래서 이번 산출물은 새로 화면을 설계하는 게 아니라, **기존에 이미 결정됐던 토큰들을 통합·정리해 정본으로 승격**하는 작업입니다. 결과물은 `docs/design-system.md`에 저장했습니다 — 요청서 6번이 명시적으로 이 경로를 지정했고, `docs/legal/consent-templates.md`(법무 부서가 화면 코드에서 직접 참조하도록 만든 정본 문서)와 같은 성격의 문서이기 때문입니다. 이 outbox 문서는 그 결정 과정과 화면별 마이그레이션 메모를 남기는 용도입니다.

**참고**: 요청 6번은 `colors.ts`/`typography.ts`/`spacing.ts` "형태 제안"을 요청했습니다. 디자인 부서가 실제 `app/theme/*.ts` 파일을 만들어 앱 코드에 연결하는 것은 개발 부서 영역이라고 판단해, `docs/design-system.md` 6절에 그대로 복사해 쓸 수 있는 코드 스니펫만 제안 형태로 남겼습니다. 파일 생성·기존 화면 리팩토링은 개발 부서 작업으로 남겨둡니다.

---

## 1. 요청 사항별 처리

### (1) 브랜드 컬러 팔레트
기존 두 문서의 토큰을 통합했습니다. 새로 추가한 것은 `color.neutralSurface`(#F1F0EC) 하나뿐이며, 이는 `outbox/design-reservation-calendar-2026-07-29.md`에서 제안했던 "취소 상태는 회색조로" 결정을 시스템 레벨 토큰으로 승격한 것입니다.

**공비서류 앱처럼 상태를 직관적 컬러로 구분**하라는 요청에 대해서는, 대기=코럴/확정=그린/취소=중립회색 3색 매핑을 확정하고, **빨강(danger)은 비즈니스 상태에서 완전히 제외**하는 원칙을 명문화했습니다(`docs/design-system.md` 1-1절). 공비서/네이버예약류 앱은 보통 빨강을 "취소/거절"에 쓰는데, 이 팀은 이미 그 반대 결정(경고 피로 방지)을 내린 상태였어서 그 결정을 그대로 시스템 원칙으로 격상했습니다 — 레퍼런스 앱을 그대로 따르지 않은 지점이니 개발 부서가 참고하면 좋겠습니다.

### (2) 타이포그래피 스케일
`docs/design-system.md` 2절. 커스텀 폰트 도입은 이번 범위에 포함하지 않았습니다(요청서에 폰트 파일/라이선스 언급이 없었고, 시스템 폰트로도 크기/굵기 스케일만 통일하면 "회색 버튼, 시스템 폰트" 문제의 상당 부분은 해결됨). 폰트 자체를 바꾸고 싶다면 별도 요청으로 받는 걸 제안합니다.

### (3) 스페이싱/간격 시스템
8px 그리드 기반으로 정리했고(`docs/design-system.md` 3절), radius를 4단계(4/10/14/20px)로 축소했습니다. 현재 화면들의 radius 값(3, 4, 8, 12, 20, 28px)이 왜 이렇게 다양해졌는지는 코드 히스토리로는 알 수 없었고, 아마 화면마다 그때그때 정한 값으로 보입니다.

### (4) 공통 컴포넌트 스타일
버튼/입력창/카드/체크박스/배지를 `docs/design-system.md` 4절에 정리했습니다. 버튼 쪽에서 규칙을 하나 명시적으로 추가했습니다: **"진행" 버튼(`ink.900`)과 "선택/강조" 버튼(`accent`)의 색을 분리**하는 규칙인데, 이건 `outbox/design-shop-onboarding-2026-07-27.md`에서 이미 결정했던 것을 전체 시스템 규칙으로 넓힌 것입니다. 화면당 Primary 액션은 하나만 두고 나머지는 Secondary/Ghost로 낮추라는 지침도 같이 넣었습니다 — 지금 `CustomerReservationRequestScreen`에는 `accent` 배경 버튼이 여러 군데(제출, 재시도 등) 쓰이고 있어 실제 리팩토링 시 위계 정리가 필요합니다.

체크박스는 현재 시각 크기(20px)가 SKILL.md의 44px 터치 타겟 원칙에 못 미치는 걸 확인해서, 시각 크기는 유지하되 `hitSlop`으로 탭 영역만 넓히는 방법을 명시했습니다(`docs/design-system.md` 3절 "터치 타겟" 및 4-4절).

### (5) 아이콘 세트 방향
`lucide-react-native`를 제안했습니다(`docs/design-system.md` 5절). 다만 업종 카테고리 아이콘(골프레슨/피부관리/눈썹스튜디오/기타, 지금은 이모지)은 line icon 세트에 딱 맞는 기성 아이콘이 없을 가능성이 커서, 이 4개만 예외적으로 커스텀 제작하는 걸 권장했습니다. 나머지(체크, 화살표, 캘린더, 전화 등)는 lucide로 충분합니다.

### (6) 문서화
`docs/design-system.md`에 코드 그대로 옮길 수 있는 형태(`colors.ts`/`typography.ts`/`spacing.ts` 스니펫)로 작성했습니다.

---

## 2. 상태별 컴포넌트 분기 요약

이번 산출물은 특정 화면의 상태 분기가 아니라 시스템 토큰이므로, 상태 분기표 대신 **토큰이 적용되는 컴포넌트 상태**를 요약합니다.

| 컴포넌트 | 분기 | 참고 |
|---|---|---|
| 버튼 | Primary(진행) / Primary(선택) / Secondary / Ghost / Disabled | `docs/design-system.md` 4-1 |
| 배지 | 대기 / 확정 / 취소 (+ 시스템 에러는 배지가 아닌 별도 배너로 처리) | `docs/design-system.md` 1-2 |
| 체크박스 | 미체크 / 체크 | `docs/design-system.md` 4-4 |
| 입력창 | 기본 / 포커스 / (칩·시트로 대체되는 경우) | `docs/design-system.md` 4-2 |

---

## 3. 개발 참고

- `docs/design-system.md` 6절의 `colors.ts`/`typography.ts`/`spacing.ts` 스니펫을 `app/theme/`에 실제 파일로 만드는 것부터 시작하는 걸 권장합니다. 이전에 있던 `app/lib/theme.ts`가 삭제된 채로 재생성되지 않았으니(2026-07-28 status.md), 이번엔 세 화면이 공유하는 단일 파일로 만들어야 또 화면마다 값이 흩어지는 문제가 재발하지 않습니다.
- 세 화면의 하드코딩 값 → 토큰 매핑 힌트:
  - `ShopOnboardingScreen`: `#333`/`#1a1a1a` → `ink.900`, `#999`(체크박스 테두리) → `ink.400`, `#555` → `ink.600`, `#d32f2f`(에러 텍스트) → `danger`
  - `ReservationCalendarScreen`: 기존에 취소 상태에 쓰던 danger 계열 → `neutralSurface`/`ink.400`로 교체 (이미 `outbox/design-reservation-calendar-2026-07-29.md`에서 결정된 사항, 이번에 시스템 토큰으로 재확인)
  - `CustomerReservationRequestScreen`: `#ccc`(입력창 테두리) → `border`, `#f1f1f1`(비활성 배경) → `ink.400` 톤 다운, radius 3/4/8/12/20/28 → `radius.sm/md/lg/pill` 4단계로 정리
- 이번 작업은 토큰 "정의"까지이며, 세 화면에 실제로 적용하는 리팩토링은 범위에 포함하지 않았습니다. 리팩토링 시 화면별 시각적 회귀가 없는지 확인이 필요합니다(특히 체크박스 hitSlop 추가, 취소 상태 색 변경 — 이미 재확인된 사항).
- 커스텀 폰트, 업종 카테고리 커스텀 아이콘(4종) 제작은 이번 범위 밖입니다. 필요해지면 별도 요청 바랍니다.

## 4. 첨부
- 없음 (이번 산출물은 시스템 토큰 문서이며, 화면 레이아웃 변경이 없어 SVG 목업은 생략함 — 기존 화면별 SVG는 `outbox/design-shop-onboarding-2026-07-27.svg`, `outbox/design-customer-reservation-request-2026-07-28.svg`, `outbox/design-reservation-calendar-2026-07-29.svg` 참고)
