# 디자인 시스템 (전체 화면 공통)

이 문서는 앱 전체가 공유하는 브랜드 토큰(컬러/타이포/스페이싱)과 공통 컴포넌트 스타일을 한 곳에서 관리하기 위한 것입니다.
출처는 `inbox/done/design-request-2026-07-29.md`(전체 디자인 시스템 수립 요청)이며, 그 이전에 화면별 설계 문서(`outbox/design-shop-onboarding-2026-07-27.md`, `outbox/design-customer-reservation-request-2026-07-28.md`, `outbox/design-reservation-calendar-2026-07-29.md`)에서 화면마다 조금씩 다르게 반복 정의되던 토큰을 하나로 통합·확정한 버전입니다.

화면 코드에서는 이 문서의 값을 그대로 복사해 쓰지 말고, 아래 3절의 코드 제안을 참고해 `app/theme/colors.ts` / `app/theme/typography.ts` / `app/theme/spacing.ts`(또는 팀이 선호하는 경로)로 실제 상수 파일을 만들어 import해서 쓰세요. 토큰을 바꿔야 할 때는 이 문서와 해당 상수 파일을 함께 수정합니다.

**현재 상태(2026-07-29 기준)**: 세 화면(`ShopOnboardingScreen`, `ReservationCalendarScreen`, `CustomerReservationRequestScreen`) 모두 이 토큰을 코드로 갖고 있지 않고, 화면마다 `#1a1a1a`, `#ccc`, `#999`, `#f1f1f1`, `#d32f2f` 같은 하드코딩된 값을 제각각 씁니다. 이 문서는 그 상태를 정리하기 위한 것이며, 실제 리팩토링은 개발 부서 작업입니다.

---

## 0. 2026-08-26 전면 교체 (민트 팔레트)

Claude Design 프로젝트 "다중 업종 예약 상세 화면"의 "사장님 화면 (타임라인).dc.html" 시안을 앱 전체
디자인 시스템으로 채택했다. 아래 1~3절의 컬러·타이포·스페이싱 토큰을 전면 교체했고(이전 웜 코럴
팔레트는 폐기), 5-1절 하단 탭바를 상단 인디케이터 → 밑줄 인디케이터 구조로 바꿨다. 이 절 이후의
내용은 모두 새 값 기준이며, 표에는 참고용으로 이전 값을 함께 남긴다.

핵심 변경:
- 브랜드 accent가 웜 코럴(`#FF8A3D`)에서 민트그린(`#0F9B7E`)으로 바뀌고, "확정" 상태색(`success`)과
  같은 값을 공유한다(더 이상 별도 그린 계열이 아님).
- accent가 겸하던 "대기/주목" 의미는 신규 `warning`(`#C97A1A`) 토큰으로 분리했다. 기존 코드에서
  대기·초대중·체험기간 등에 `colors.accent`를 직접 참조하던 곳은 이제 색이 틀려지므로(민트로 바뀜)
  화면별 리팩토링 때 `colors.warning`으로 바꿔야 한다.
- Pretendard 폰트를 `expo-font`로 네이티브 로드한다(`app/assets/fonts/pretendard/`, `App.tsx`).
  타이포 스케일도 실측값에 맞춰 조정했다(2절).
- 폰트/컬러 교체는 `app/theme/` 토큰을 참조하는 화면·컴포넌트에는 자동 반영되지만, 화면 로컬에서
  `colors.accent`를 "대기" 의미로 하드코딩 참조한 곳(예: 구독 화면의 체험 상태, 월별 캘린더 그리드의
  대기 점 색)은 자동으로 맞게 바뀌지 않는다 — 화면 재작업 시 개별 확인 필요.

---

## 1. 컬러

### 1-1. 베이스

| 토큰 | 값 | 용도 |
|---|---|---|
| `color.bg` | `#F2F4F6`(2026-08-26, 이전 `#F1EEE6`) | 전체 화면 배경 |
| `color.surface` | `#FFFFFF` | 카드, 입력창, 바텀시트 배경 |
| `color.border` | `#E5E8EB`(이전 `#E4E1DA`) | 기본 테두리 |
| `color.ink.900` | `#191F28`(이전 `#1B1F3B`) | 타이틀, 본문 강조, Primary 버튼 배경 |
| `color.ink.600` | `#4E5968`(이전 `#4A4E68`) | 보조 텍스트 |
| `color.ink.400` | `#8B95A1`(이전 `#8A8D9E`) | placeholder, 비활성 텍스트, 중립 상태(취소 등) |
| `color.ink.300` | `#B0B8C1`(2026-08-26 신규) | ink.400보다 한 단계 옅은 톤 — 비활성 점, 리스트 chevron(›), 빈 시간 캡션 |
| `color.accent` | `#0F9B7E`(2026-08-26, 이전 `#FF8A3D`) | 브랜드 CTA, 선택 상태, **확정 상태**(민트그린) — 더 이상 "대기" 의미는 겸하지 않음(아래 warning 참고) |
| `color.accent.tint` | `#E6F5F1`(이전 `#FFF3E9`) | 선택된 카드/칩 배경, 확정 상태 배지 배경 |
| `color.success` | `#0F9B7E`(2026-08-26, 이전 `#3E8E5C`) | 성공, 확정 상태 — `accent`와 동일값(새 시안은 둘을 구분하지 않음) |
| `color.success.tint` | `#E6F5F1`(이전 `#EAF6EE`) | 성공 화면/확정 배지 배경 |
| `color.warning` | `#C97A1A`(2026-08-26 신규) | 대기 상태, 초대중, 체험 기간 — 기존에 `accent`가 겸하던 "대기/주목" 의미를 분리 |
| `color.warning.tint` | `#FFF4E5`(2026-08-26 신규) | 대기/초대중/체험 배지 배경 |
| `color.danger` | `#F04452`(2026-08-26, 이전 `#D64545`) | **시스템 에러 + 결제 실패 전용** |
| `color.danger.tint` | `#FFEBEE`(이전 `#FDECEC`) | 에러 토스트/배너 배경 |
| `color.neutralSurface` | `#F2F4F6`(2026-08-26, 이전 `#F1F0EC`) | 취소 등 "일상적 상태 변화" 배지 배경 — 2026-08-26부터 `color.bg`와 동일값(새 시안은 배경과 구분하지 않고 카드 대비를 surface+그림자로만 낸다, 1-5절 참고) |

**신규 — 고객 아바타 팔레트(`color.customer[0~4]`, 2026-08-26)**: `#E7EEF6`/`#4C6B8A` · `#EAF0E7`/`#5C7A52` · `#F0EAE4`/`#8A7360` · `#E9EDF1`/`#55636F` · `#F3E9EC`/`#9C6B78` (각 배경/텍스트 쌍). 기존에는 고객 아바타가 `ink.400` 고정 단색이었으나("직원 팔레트와 섞이면 안 된다"는 기존 원칙, `CustomerAvatar.tsx` 주석 참고) 새 시안은 고객마다 다른 파스텔 톤을 쓴다. 토큰만 먼저 정의해두었고 `CustomerAvatar.tsx`의 색 선택 로직 반영은 화면 재작업(홈/캘린더) 단계에서 처리한다.

**직원 아바타 컬러** (`color.staff[0~4]`, `outbox/design-staff-management-2026-07-30.md` 1절에서 최초 정의, 2026-08-07 `app/theme/colors.ts`에 반영): `#5B7FA6`(더스티 블루) · `#8B6BA6`(뮤트 라벤더) · `#4A9B8F`(틸) · `#9B8B4A`(올리브 골드) · `#B06B8F`(더스티 로즈). 상태색 계열(코럴/그린/빨강)과 겹치지 않는 별도 팔레트이며, `staffOptions` 배열 순서(accepted_at 오름차순)로 인덱싱하고 5명 초과 시 순환 재사용한다(`app/lib/staffColor.ts`). 새 예약 폼의 담당 직원 칩, 예약 카드 담당자 줄, 직원별 컬럼 캘린더(4-8절) 헤더에서 공통으로 재사용한다.

**원칙 — 빨강(danger)은 비즈니스 상태에 쓰지 않는다.** `outbox/design-reservation-calendar-2026-07-29.md`에서 이미 결정한 대로, 예약 취소는 사장님 입장에서 "위험"이 아니라 "일상적으로 발생하는 상태 변화"입니다. `danger`를 취소 같은 정상 비즈니스 흐름에 쓰면 실제 에러(네트워크 실패 등)와 시각적으로 구분이 안 되어 경고 피로(alert fatigue)가 생깁니다. **`danger`는 앱이 뭔가 실패했을 때만 쓰고, 비즈니스 상태 전환에는 절대 쓰지 않습니다.**

**보완(2026-08-05, 결제/구독 화면 검토)** — "비즈니스 상태 전환"과 "실패"를 가르는 기준은 상태의 이름이 아니라 **그 전환이 의도되고 정상적으로 종료된 흐름인가, 아니면 완료돼야 할 것이 완료되지 않은 것인가**입니다. 예약 취소·결제 취소·환불 완료는 모두 전자(neutral)이고, 결제 실패·구독 결제 지연/만료는 후자(danger)입니다. 후자는 원인이 앱의 기술적 오류가 아니어도(카드 거절, 구독 미납 등 사용자/PG 쪽 사유여도) danger를 씁니다 — "네트워크 실패, 조회 실패"는 이 원칙의 예시일 뿐 전부가 아니며, 핵심은 "완료돼야 할 것이 완료되지 않았는가"입니다(`outbox/design-payment-review-2026-08-05.md` 2·3절).

### 1-2. 상태(status) 배지 — 공통 매핑

예약 상태는 화면마다(운영자 캘린더, 고객 조회 등) 반복해서 나타나므로 색 매핑을 여기서 한 번만 정의하고 모든 화면이 참조합니다.

| 상태 | 배지 배경 | 배지 텍스트 | 강조 바/점 |
|---|---|---|---|
| 대기(pending) | `warning.tint` | `warning` | `warning` |
| 확정(confirmed) | `success.tint` | `success` | `success` |
| 취소(cancelled) | `neutralSurface` | `ink.400` | `ink.400` |
| (참고) 시스템 에러 | `danger.tint` | `danger` | — |

2026-08-26 이전에는 대기(pending)가 `accent.tint`/`accent`를 썼다 — `warning`이 신설되며 분리됐다(0절 참고).

**예외 — `CustomerManagementScreen`의 "재방문" 배지는 `success`를 그대로 쓴다.** `outbox/design-ia-navigation-2026-07-31.md` 3절은 (당시 아직 없던) 고객 리스트 화면을 신규 설계하며 "재방문 여부를 배지 색으로 강조하지 않는다"는 원칙을 제안했지만, 이는 "근거 데이터 없이 임의로 '단골'을 정의하는 성급함"을 경계한 것이었습니다. 실제로는 `CustomerManagementScreen`(백로그 9번)이 이미 그 이전에 구현되어 있었고 `docs/product-spec.md`에 "재방문 = 취소 제외 2회 이상"이라는 명확한 기준이 이미 정의·배포되어 있어, 원칙이 전제한 상황(기준 미정)이 성립하지 않습니다. 따라서 초록 배지(`success`/`success.tint`)를 되돌리지 않고 예외로 유지합니다(`outbox/design-nav-review-2026-08-03.md` 2절 참고). 이 예외는 이 화면 하나에 한정되며, 새로 설계하는 화면에서는 3절의 원래 신중론(근거 없는 상태를 색으로 강조하지 않기)을 기본값으로 유지합니다.

### 1-3. 왜 이 컬러인가 (레퍼런스 대비)

요청서가 언급한 공비서/네이버예약류 앱은 대부분 파랑/초록 계열 "믿을 수 있는 SaaS" 톤이거나, 뷰티 카테고리 특유의 파스텔 톤입니다. 이 제품은 골프레슨부터 눈썹스튜디오까지 업종을 가리지 않는 멀티 카테고리 SaaS이므로, 특정 업종에 치우친 색(스포츠 그린, 뷰티 파스텔) 대신 **따뜻한 오프화이트 + 잉크 네이비 + 코럴 액센트**로 "내 사업을 운영한다"는 확신을 주는 중립적이면서도 흔한 회색 SaaS 템플릿은 아닌 톤을 유지합니다 (`outbox/design-shop-onboarding-2026-07-27.md` 0절에서 최초 정의).

### 1-4. 결제/구독 상태 배지 매핑

결제(`PaymentHistoryScreen`)와 구독(`SubscriptionScreen`)은 예약과 다른 도메인이라 1-2절 표와 분리해 여기서 정의합니다.

| 상태 | 배지 배경 | 배지 텍스트 | 화면 |
|---|---|---|---|
| 결제 대기(pending) | `neutralSurface` | `ink.400` | `PaymentHistoryScreen` |
| 결제 완료(paid) | `success.tint` | `success` | `PaymentHistoryScreen` |
| 결제 실패(failed) | `danger.tint` | `danger` | `PaymentHistoryScreen` |
| 결제 취소(cancelled) | `neutralSurface` | `ink.400` | `PaymentHistoryScreen` |
| 환불 요청됨(refund_requested) | `neutralSurface` | `ink.400` | `PaymentHistoryScreen` |
| 환불 완료(refunded) | `neutralSurface` | `ink.400` | `PaymentHistoryScreen` |
| 체험 기간(trialing) | `accent.tint` | `accent` | `SubscriptionScreen` |
| 활성(active) | `success.tint` | `success` | `SubscriptionScreen` |
| 결제 지연(past_due) | `danger.tint` | `danger` | `SubscriptionScreen` |
| 만료됨(expired) | `danger.tint` | `danger` | `SubscriptionScreen` |

- 결제의 `pending`이 예약의 "대기"(1-2절, accent)와 다른 색인 이유: 예약의 대기는 오너가 승인/거절을 **결정해야 하는 액션 대기** 상태라 accent(주목)를 쓰지만, 결제 내역의 `pending`은 오너가 화면 안에서 할 수 있는 액션이 없는 **정보성** 상태(대부분 고객이 결제를 완료하지 않고 이탈한 경우)라 neutral을 씁니다.
- `refunded`는 1차 구현 시 danger로 임시 매핑됐던 것을 neutral로 정정한 값이고, `expired`는 반대로 neutral이었던 것을 danger로 정정한 값입니다 — 근거는 1-1절 보완 원칙과 `outbox/design-payment-review-2026-08-05.md` 2·3절 참고. `expired`가 `past_due`보다 심각도가 낮게 보이면 안 되므로 둘 다 danger로 통일합니다.

### 1-5. 배경 명도 + 카드 그림자 (2026-08-06)

`color.bg`(`#FBF9F6`)와 `color.surface`(`#FFFFFF`)의 명도 대비가 1.05:1로 사실상 육안 구분이 안 되는 수준이었습니다(`outbox/design-bg-contrast-2026-08-06.md` 0절 실측). 아래 두 가지로 대응합니다.

- `color.bg`를 `#FBF9F6` → **`#F1EEE6`**로 한 단계 진하게 조정합니다(`bg` vs `surface` 대비 1.05:1 → 1.16:1). 텍스트 대비는 충분히 확인함(`ink.600` on `#F1EEE6` = 7.02:1, `ink.400` on `#F1EEE6` = 2.84:1 — 안전).
- 배경색만으로는 카드 구분이 충분히 개선되지 않아(더 진하게 하면 오히려 `border`와 `bg`가 가까워져 테두리가 묻히는 역효과가 생김), **카드 구분의 실제 주역은 그림자**로 둡니다. `surface`(흰색) 카드에만 신규 토큰 `shadow.card`(그림자 색은 순검정 대신 `ink.900` 기반, `shadowOpacity: 0.08`, `shadowRadius: 8`, `shadowOffset: {0, 2}`, Android `elevation: 2`)를 적용합니다. `neutralSurface`(연회색, 예: 지표 카드) 배경 카드는 "배경에 파묻힌 인셋 영역"이라는 다른 시각 언어라 그림자 적용 대상에서 **제외**합니다.
- 상세: `outbox/design-bg-contrast-2026-08-06.md`. 4-3절(카드)에도 반영.

### 1-6. 설정 메뉴 + 알림함 이벤트 아이콘 타일 틴트 (2026-08-09, 2026-08-10 알림함까지 범위 확장)

`SettingsScreen` 각 행의 원형 아이콘 배경 전용 파스텔 톤입니다(6절 "모드 C" 참고). 1-2절의 상태 배지 팔레트와는 성격이 다른 **장식적 카테고리 색**이라 별도로 관리합니다 — 상태를 나타내지 않으므로 1-2절의 "통제된 팔레트만" 원칙 적용 대상이 아니지만, 색이 무한정 늘어나지 않도록 신규 톤을 5개로 제한합니다. 2026-08-10부터 `blue`/`violet` 두 톤은 `NotificationInboxScreen`의 이벤트별 원형 아이콘(신규예약/리마인드)에도 재사용됩니다(색 값 변경 없음, `outbox/design-notif-calendar-home-polish-2026-08-10.md` 1-2절).

| 토큰 | 값 | 용도 |
|---|---|---|
| `tileTint.blueBg` / `tileTint.blue` | `#E7EEFB` / `#4C6FA0` | 샵 정보, 문자 자동발송 설정 |
| `tileTint.violetBg` / `tileTint.violet` | `#EFEAF7` / `#8467B0` | 직원 관리 |
| `tileTint.pinkBg` / `tileTint.pink` | `#FBEAF0` / `#C15E86` | 서비스 관리 |
| `tileTint.tealBg` / `tileTint.teal` | `#E6F4F1` / `#3D8E82` | 결제 내역, 관리자 대시보드 |
| `tileTint.peachBg` / `tileTint.peach` | `#FDEEE3` / `#D97D3D` | 구독 관리 |
| `tileTint.ratingBg` | `#F7EFDC` | 리뷰 관리 (아이콘 색은 신규 토큰 대신 기존 `color.rating` 재사용) |

`구독 관리`가 `accent`(`#FF8A3D`)와 비슷한 톤임에도 별도 토큰(`tileTint.peach`)을 쓰는 이유: `accent`는 "대기 상태 · CTA 포인트 강조" 전용 의미가 있는 토큰이라, 장식용 카테고리 색으로 재사용하면 다른 화면에서 `accent`를 볼 때 의미 혼선이 생길 수 있습니다. `staff` 팔레트를 다른 용도로 재사용하지 않는 기존 원칙과 같은 논리입니다. 상세: `outbox/design-settings-icons-2026-08-09.md` 2·3절.

---

## 2. 타이포그래피

**2026-08-26부터 Pretendard 폰트를 `expo-font`로 네이티브 로드합니다**(이전에는 커스텀 폰트 없이 시스템 폰트를 썼습니다). 폰트 파일은 `app/assets/fonts/pretendard/`(Regular/Medium/SemiBold/Bold, OFL 라이선스), 로드는 `App.tsx`의 `useFonts` 훅에서 처리합니다. **크기/굵기/자간 스케일**은 통일합니다.

| 토큰 | 크기 | 굵기 | 자간 | family | 용도 |
|---|---|---|---|---|---|
| `type.display` | 20px(이전 24~26px) | 700 | -0.3 | Pretendard-Bold | 화면 타이틀, 큰 숫자 강조 |
| `type.title` | 16px(이전 18~20px) | 700 | 0 | Pretendard-Bold | 섹션 타이틀, 빈 상태 타이틀 |
| `type.label` | 14px | 600 | 0 | Pretendard-SemiBold | 입력 필드 라벨, 서비스명, 카드 내 강조 텍스트 |
| `type.body` | 14px(이전 15px) | 400 | 0 | Pretendard-Regular | 본문, 입력값, 목록 행 텍스트 |
| `type.caption` | 12px | 400 | 0 | Pretendard-Regular | 서브텍스트, 헬프텍스트, 배지 텍스트 |
| `type.micro` | 11px | 400 | 0 | Pretendard-Regular | 요일 라벨 등 최소 단위 텍스트 |

label/caption/micro는 "사장님 화면 (타임라인).dc.html" 시안 실측값이 기존과 동일해 크기는 유지했습니다(가중치/family만 추가). display/title/body는 시안 실측값(20/16/14px)에 맞춰 낮췄습니다.

색은 1절 컬러 토큰과 조합합니다(타이틀=`ink.900`, 서브텍스트=`ink.600`, placeholder=`ink.400`). 기존 화면들이 쓰던 `#333`/`#555`/`#1a1a1a` 회색조는 전부 `ink.*` 토큰으로 교체 대상입니다.

`fontFamily` 스케일에 기본 매핑되지 않은 Medium(500)도 로드는 해두었습니다(`app/theme/typography.ts`의 `fontFamily.medium`) — 필요한 컴포넌트에서 개별적으로 참조할 수 있습니다.

---

## 3. 스페이싱

8px 기본 그리드를 쓰되, 필드/카드 사이는 "정보 밀도는 유지하되 그룹 구분은 뚜렷하게"라는 원칙(SKILL.md 3번 원칙)에 따라 4px보다 넉넉하게 잡습니다.

| 토큰 | 값 | 용도 |
|---|---|---|
| `space.xs` | 4px | 아이콘-텍스트 간격 등 최소 여백 |
| `space.sm` | 8px | 배지 내부 패딩, 칩 간격 |
| `space.md` | 12px | 카드 내부 패딩(compact) |
| `space.lg` | 16px | 카드 내부 패딩(default), 섹션 좌우 여백 |
| `space.xl` | 20px | 입력 필드 그룹 간 세로 간격 |
| `space.xxl` | 24~32px | 화면 상단/하단 여백, 섹션 간 간격 |

### 라운드(radius)

| 토큰 | 값 | 용도 |
|---|---|---|
| `radius.sm` | 4px | 체크박스 |
| `radius.md` | 10px | 입력창 |
| `radius.lg` | 14px | 카드(컴팩트/타임라인), 버튼 |
| `radius.xl` | 16px(2026-08-26 신규) | 카드(패널형 — 설정/요약류) |
| `radius.pill` | 20px 이상(또는 height/2) | 배지, 세그먼트 토글, 고스트 버튼 |

현재 화면들은 3px/4px/8px/12px/20px/28px가 파일마다 뒤섞여 있습니다(`app/screens/CustomerReservationRequestScreen.tsx` 기준). 위 5단계로 통일합니다. `space.*` 기본 스케일(xs~xxl)은 2026-08-26 시안 채택 이후에도 변경 없음 — 시안의 세부 픽셀값(6/10/14 등)은 목업이 토큰 없이 자유값을 쓴 결과로 보고, 구현 시 가장 가까운 토큰에 맞춥니다.

### 터치 타겟 (SKILL.md 4번 원칙)

모든 탭 가능 요소는 **최소 44×44px**을 실제로 탭 가능한 영역으로 확보합니다. 시각적 크기가 44px보다 작아도 되는 요소(체크박스 20px, 아이콘 버튼 22px 등)는 `hitSlop` 또는 패딩으로 탭 영역만 44px까지 넓힙니다.
- 현재 `ShopOnboardingScreen`/`CustomerReservationRequestScreen`의 동의 체크박스(`styles.checkbox`)는 시각 크기 20×20px에 `hitSlop`이 없어 실제 탭 영역이 44px 미만입니다 — 리팩토링 시 `hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}` 추가를 권장합니다(시각 크기는 20px 유지, 탭 영역만 확장).

---

## 4. 공통 컴포넌트 스타일

### 4-1. 버튼

| 상태 | 배경 | 텍스트 | 테두리 |
|---|---|---|---|
| Primary (진행) | `ink.900` | `#FFFFFF` | 없음 |
| Primary (선택/포인트, 예: CTA 강조) | `accent` | `#FFFFFF` | 없음 |
| Secondary | 투명 | `ink.600` | 없음 (텍스트 버튼) |
| Ghost | 투명 | `accent` | `accent` 1.5px |
| Disabled | `ink.400`의 20% 톤(또는 `#E4E1DA`) | `ink.400` | 없음 |

- 높이 44px 이상, radius `radius.lg`(14px), 텍스트는 `type.label`(weight 600)
- **"진행(다음 단계로)"과 "선택/포인트(강조)"는 서로 다른 색을 쓴다** — `ink.900`(진행)과 `accent`(선택/포인트) 두 강조색의 역할을 분리하는 것이 이 시스템의 핵심 규칙입니다(`outbox/design-shop-onboarding-2026-07-27.md` 2-(2) 참고). 한 화면에 두 종류의 "중요해 보이는" 버튼이 있으면 사용자가 어디로 가야 할지 헷갈리므로, 화면당 Primary는 하나만 두고 나머지는 Secondary/Ghost로 격하합니다.

### 4-2. 입력창(TextInput)

- `surface` 배경, `border` 1px, radius `radius.md`(10px)
- 텍스트 `type.body`(15px), placeholder 색 `ink.400`
- 포커스 시 테두리 `ink.900` 또는 `accent`(선택 입력형 필드일 때)로 전환
- 자유 텍스트로 입력받으면 형식 오류가 나는 값(시각 등)은 텍스트 입력 대신 칩/시트 선택형으로 대체 — 예: 시작 시각 선택(`outbox/design-reservation-calendar-2026-07-29.md` 2-(2))

### 4-3. 카드

- `surface` 배경, `border` 1px, radius `radius.lg`(14px), 내부 패딩 `space.lg`(16px)
- 상태를 표현해야 하는 카드(예약 카드 등)는 좌측에 4px 상태 컬러 바 (1-2 상태 매핑 참고)
- **그림자(2026-08-06 설계, 2026-08-08 구현, 1-5절)**: `surface` 배경 카드에는 `shadow.card` 토큰(7절 코드 참고)을 적용해 배경과의 구분을 강화한다. `neutralSurface` 배경 카드(지표 칩 등)는 적용 대상이 아니다(1-5절 참고). 전체 화면의 카드 스타일에 적용 완료 — `app/components/Card.tsx`(신규, 2026-08-08)로 공용 컴포넌트를 추출했으나 기존 화면들은 각자의 `StyleSheet`에 동일 스펙을 이미 갖고 있어 그대로 두고 그림자만 추가함(대규모 JSX 교체 없이 진행, 위험 최소화). 새 카드를 만들 때는 이 컴포넌트를 우선 사용할 것.

### 4-4. 체크박스

- 시각 크기 20×20px, radius `radius.sm`(4px)
- 미체크: `surface` 배경, 테두리 `ink.400`(현재 `#999`에서 변경)
- 체크: 배경 `ink.900`, 체크 아이콘 흰색
- 탭 영역은 3절 "터치 타겟" 기준으로 44px까지 `hitSlop`으로 확장

### 4-5. 배지(상태 표시)

- pill 형태(radius `radius.pill`), 내부 패딩 좌우 `space.sm`~`space.md`, 텍스트 `type.caption`(12px, weight 600)
- 배경/텍스트 색은 1-2 상태 매핑을 그대로 사용 — 새로운 상태가 추가되면 이 표를 먼저 갱신하고 화면 코드에 반영

### 4-6. 행 확장 편집기(인라인)

이 프로젝트에는 모달/오버레이 컴포넌트(바텀시트 등)가 아직 없습니다. 리스트의 한 행을 탭해서 그 자리에서 편집 UI를 펼치는 화면(`SmsSettingsScreen`의 리마인드/상태 알림 행, `StaffManagementScreen`의 "+ 직원 초대")은 모두 아래 패턴을 씁니다 — 새 오버레이 컴포넌트를 만들지 않고 기존 레이아웃 안에서 펼칩니다.

- 행 헤더(라벨 + 토글/버튼)를 탭하면 그 행 바로 아래에 `editor` 블록이 펼쳐짐(상단 `border` 1px로 헤더와 구분)
- 한 번에 하나만 펼치는 화면(예: `SmsSettingsScreen`의 `expandedKey`)과, 펼침 자체가 화면 유일 액션이라 여러 개를 동시에 열어도 되는 화면(예: `StaffManagementScreen`의 폼 토글)이 있을 수 있음 — 화면 성격에 맞게 판단
- 이전 설계 문서(`outbox/design-staff-management-2026-07-30.md`, `outbox/design-ia-navigation-2026-07-31.md` 6-(2)절)가 "바텀시트 재사용"이라 적었던 부분은 실제로는 이 인라인 확장 패턴으로 구현됨(`outbox/design-sms-settings-review-2026-08-04.md` 참고) — **바텀시트는 아직 이 프로젝트에 존재하지 않는 컴포넌트이므로, 새 설계에서 "바텀시트"를 기본값으로 참조하지 말고 이 절을 먼저 검토할 것**

### 4-7. 외부 결제 대기 상태

결제(`PaymentStep`)처럼 화면이 외부 사이트(PG 체크아웃)로 나갔다가 돌아오는 것을 기다려야 하는 흐름에서는, **"아직 안 나갔을 때"와 "나갔다가 돌아와서 기다리는 중"을 반드시 시각적으로 구분**합니다. 두 상태를 구분하지 않으면 아직 버튼도 안 눌렀는데 "결과를 확인하는 중"이라는 문구가 보이는 모순이 생깁니다.

- **나가기 전**: Primary(`accent`) 버튼 + 다음에 무슨 일이 일어나는지 알려주는 캡션(예: "버튼을 누르면 결제 페이지로 이동해요")
- **나갔다 온 후(대기 중)**: 버튼은 4-1절 위계에 따라 Ghost로 격하하고 라벨도 재진입 의미("결제 페이지 다시 열기")로 바꿈. 그 아래 스피너 + 상태 문구를 그 상태만의 전용 블록으로 분리해 화면이 비어 보이지 않게 함
- 이 전환은 컴포넌트 로컬 상태(예: `hasOpenedCheckout`)로 관리하고, 서버 폴링 상태(store)와는 분리합니다 — 폴링은 인텐트가 만들어지자마자 시작되지만, 사용자가 실제로 나갔는지는 로컬 UI 상태만 압니다.

첫 적용 사례: `outbox/design-payment-review-2026-08-05.md` 1절.

### 4-8. 컬럼형 스케줄 그리드 (2026-08-06)

`ReservationCalendarScreen`처럼 "직원별 컬럼 × 시간대별 행"으로 하루를 보여줘야 하는 화면에서 쓰는 패턴입니다. 이 프로젝트에는 캘린더/제스처 전용 라이브러리가 없어(`app/package.json` 확인) RN 코어 컴포넌트만으로 구현합니다.

- 그리드 전체(헤더 행 + 시간 행)를 **가로 `ScrollView`** 하나로 감싸 헤더와 본문이 항상 같은 좌우 위치에서 함께 움직이게 합니다.
- 그 안에 **세로 `ScrollView`(`stickyHeaderIndices={[0]}`)**를 두어 0번째 자식(헤더 행)만 세로 스크롤 시 상단에 고정합니다.
- 즉 `가로 ScrollView > 세로 ScrollView(sticky header) > [헤더 행, 시간 행...]` 구조.
- 각 컬럼 안의 항목(예약 등)은 시작~종료 구간에 걸치는 하나의 블록으로, 절대 위치(`top`/`height`를 시간 오프셋으로 계산)로 배치합니다 — RN의 흔한 "day-view 캘린더" 구현 방식입니다.
- 빈 칸은 점선(dashed) 테두리로 구분하고, 항목 색은 이 문서의 기존 상태 매핑(1-2절 등)을 그대로 재사용합니다(그리드 전용 신규 컬러를 만들지 않음).
- 상세 정보는 별도 오버레이가 아니라 4-6절 인라인 확장 패턴으로 그리드 바로 아래에 펼칩니다.
- 첫 적용 사례: `outbox/design-staff-column-calendar-2026-08-06.md`(직원별 컬럼 캘린더).

#### 4-8-1. 0~1명 — 타임라인 리스트 (2026-08-09)

활성 직원이 0~1명일 때는 컬럼 그리드 대신 단일 리스트를 쓰되, 아래 4가지를 얹습니다: (1) 날짜 네비게이션 아래 "오늘 N건 · HH:mm 첫 예약 · HH:mm 마지막 예약" 요약 줄, (2) 카드 왼쪽 8px 점 + 카드 사이 1px 세로선으로 이어지는 타임라인 레일(컬럼 그리드에는 시간축이 이미 있어 적용하지 않음), (3) 카드 헤더에 소요시간 칩("⏱ 1시간" 등, 신규), (4) 연속 예약 사이 유휴시간이 있으면 "N분 공백" 캡션. 담당자 줄(`rowStaffLine`)은 직원이 한 명뿐이라 정보값이 없어 이 모드에서만 숨김(`ReservationRow`의 `showStaffLine` prop, 기본값 `true`). 상세: `outbox/design-calendar-daily-views-2026-08-09.md` 3절.

#### 4-8-2. 3명 이상 — 필터칩 + 기존 렌더러 재사용 (2026-08-09)

활성 직원 3명 이상(임계값은 개발 부서가 확정, 권장값 3)이면 날짜 네비게이션 아래 단일 선택 필터칩 바("전체 N" + 직원별 칩, 아바타 색은 `color.staff` 팔레트 재사용)를 추가합니다. "전체" 선택 시 기존 컬럼 그리드(4-8절)를 전체 `staffOptions`로 렌더링하고, 특정 직원 1명 선택 시 4-8-1절 타임라인 리스트를 그 1명으로 필터링한 `staffOptions`로 렌더링합니다 — 새 "통합 리스트" 컴포넌트를 만들지 않고 기존 두 렌더러를 스위칭하는 방식입니다. 상세: `outbox/design-calendar-daily-views-2026-08-09.md` 5절.

#### 4-8-3. 월별 뷰 — 히트맵 그리드 + 팝업 (백로그 15번, 2026-08-09)

`ReservationCalendarScreen` 상단에 "일별/월별" 세그먼트 토글(선택=`ink.900` 배경+`surface` 텍스트, 미선택=배경 없이 `ink.400` 텍스트 — 4-1절 세그먼트 컨트롤에 가까운 시각, 기존 필터칩과는 다름)을 추가하고, 월별 선택 시 아래를 렌더링합니다.

- **월 네비게이션**: "‹ 이전달 · YYYY년 M월 · 다음달 ›" — 일별 뷰 날짜 네비게이션과 동일한 화살표 스타일, 단위만 월.
- **그리드**: 7열(월~일, 월요일 시작) × 5~6행. 이전/다음 달 필러 day는 `ink.400` 숫자만(탭 비활성, dot 없음 — 그 달 데이터를 애초에 조회하지 않는 성능 설계와 직결). 오늘 셀은 `surface` 배경 + `ink.900` 1.5px 테두리. 각 셀: 날짜 숫자 + 최대 3개 dot(그날 예약을 `start_at` 오름차순 정렬해 앞 3건만, 색은 대기=`accent`/확정=`success`/취소=`ink.400`) + 4건째부터 "+N"(`ink.400`, micro). 그리드 하단에 범례("● 대기 ● 확정 ● 취소") 고정.
- **날짜 탭 → 요약 팝업**: 이 프로젝트 최초의 오버레이 컴포넌트(4-6절 "인라인 확장" 원칙의 명시적 예외 — 그리드 셀 하나가 여러 항목의 요약이라 인라인으로 펼치면 그리드 레이아웃이 깨지기 때문). RN `Modal`(`transparent`, `animationType="slide"`)로 구현, 반투명 `ink.900` 40% 배경 위에 그리드가 dimmed 상태로 계속 보이고 하단에서 카드가 올라옵니다. 카드: 헤더(날짜 라벨 + × 닫기) → 요약 줄("예약 N건 · HH:mm 첫 예약 · HH:mm 마지막 예약", 4-8-1절 요약 줄과 동일 포맷) → 스크롤 가능한 프리뷰 리스트 → 하단 고정 "일별 상세보기 ›" 버튼. 배경 탭으로도 닫힙니다.
- **프리뷰 행**(`ReservationPreviewRow`, 신규): `ReservationRow`의 카드/타이포 토큰만 재사용하고 확정/취소 액션 버튼은 뺀 축소판(고객 아바타 + 고객명·서비스명 + 시간 + 상태 배지). **고객 아바타는 항상 기존 `CustomerAvatar`(중립 `ink.400` 고정색)를 씁니다** — 14-5에서 이미 확정한 "고객 아바타는 직원 팔레트와 혼동되지 않게 항상 중립색" 원칙을 그대로 따릅니다.
- **실제 액션은 팝업에서 하지 않습니다**: "일별 상세보기"를 눌러야만 `selectedDate`가 그 날짜로 갱신되고 일별 뷰로 전환됩니다(확정/취소 등은 일별 뷰에서만 가능).
- **성능**: 월 그리드 쿼리는 `select('id,start_at,status')`(컬럼 최소화) + `start_at`을 정확히 그 달 범위로 제한(`shop_id, start_at` 복합 인덱스 재사용, `supabase/migrations/0002_create_reservations.sql`). 팝업은 별도로 그 날짜 하루만 다시 조회(일별 뷰 조회와 동일한 쿼리 형태, 다만 팝업 전용 상태로 분리 관리 — 팝업만 열어보고 닫아도 일별 뷰의 `selectedDate`에 영향 없음). 월 300~500건(하루 평균 10~16건)을 넘어서면 클라이언트 그룹핑 대신 RPC(`get_month_reservation_summary` 등) 집계로 전환을 권장.
- 상세: `outbox/design-calendar-monthly-view-2026-08-09.md`.

### 4-9. 빈 상태(Empty State) (2026-08-07)

리스트/대시보드가 비어 있을 때 텍스트만 보여주지 않고, 아래 구조를 공통으로 씁니다 (감사 결과 8개 화면 중 1곳만 이 구조였음 — `outbox/design-icon-set-2026-08-07.md` 0절):

- `neutralSurface` 배경 원 72px 안에 6절 아이콘 세트의 아이콘(28px, `ink.400`) 중앙 배치
- 타이틀: `type.title.fontSize - 1`, weight `type.title`, `ink.900`, 가운데 정렬
- 서브텍스트(선택): `type.body`, `ink.600`, 가운데 정렬
- 별도 CTA 버튼은 넣지 않는다 — 대부분 화면 헤더에 이미 "+ 추가" 버튼이 상시 노출돼 있어 중복이 됨(예외: `HomeDashboardScreen`은 기존 인라인 등록 버튼 유지)
- 공용 컴포넌트 `EmptyState` 추출 권장(아직 미착수) — `outbox/design-icon-set-2026-08-07.md` 6절 props 정의 참고
- 아이콘 색은 항상 중립(`ink.400`)으로 통일한다 — `accent`/상태색을 빈 상태에 쓰지 않는다(3절 참고, `ReviewsScreen`이 과거 `accent`를 잘못 적용했던 사례를 보정함)

#### 4-9-1. `size="lg"` 대형 일러스트 + CTA (2026-08-09)

일부 빈 상태(홈/캘린더의 "오늘 예약 없음", 고객 관리의 "등록된 고객 없음", 알림함의 "새로운 알림이 없어요" — 총 4개 호출부)는 위 소형(72px 원 + 28px 아이콘) 대신 더 큰 일러스트를 씁니다. `EmptyState`에 `size?: 'sm' | 'lg'`(기본 `'sm'`, 나머지 사용처는 변경 없음), `ctaLabel?: string`, `onCtaPress?: () => void`(둘 다 없으면 버튼 미렌더) props를 추가합니다. `size="lg"`일 때는 72px 원 컨테이너 없이 화면 가로폭의 40~50%(약 140~160px) 크기의 전용 일러스트 컴포넌트(`CalendarEmptyIllustration`/`CustomersEmptyIllustration`/`NotificationsEmptyIllustration`)를 직접 렌더링합니다 — 본체는 `ink.900` 라인(채우기 없음), 우하단/우상단에 `accent` 색 배지 원 하나만 포인트로 채웁니다(accent는 넓은 면적 대신 포인트로만 쓰는 기존 원칙 재사용). CTA가 있으면 기존 Primary 버튼 스타일을 서브텍스트 아래에 둡니다. `HomeDashboardScreen`은 기존에 별도로 두던 인라인 등록 버튼을 이 `ctaLabel`로 흡수·통합합니다(4-9절 원 예외 조항은 이 변경으로 해소됨). `ReservationCalendarScreen`은 화면에 상시 노출된 "+ 새 예약" 버튼과 중복되므로 CTA를 넣지 않습니다. 상세: `outbox/design-emptystate-upgrade-2026-08-09.md`.

---

## 5. 네비게이션 패턴

전체 앱 정보구조는 하단 탭 5개(홈/캘린더/고객/알림/설정)로 구성한다. 상세 화면 설계는 `outbox/design-ia-navigation-2026-07-31.md` 참고, 배경은 `inbox/done/design-request-2026-07-30-ia.md`.

### 5-1. 하단 탭바

- 5개 탭 고정: 홈(`home`) · 캘린더(`calendar-days`) · 고객(`users`) · 알림(`bell`) · 설정(`settings`) — 아이콘은 5절 아이콘 세트(`lucide-react-native`) 기준, 20px.
- 비활성: 아이콘/라벨 `ink.400`.
- **2026-08-26 변경 — 인디케이터 위치를 상단 바에서 밑줄로 바꿨다**("사장님 화면 (타임라인).dc.html"의 `TabBar (타임라인)` 컴포넌트 기준). 활성: 아이콘/라벨 `accent`(민트) + 라벨 아래 24×3px `accent` 밑줄(radius pill). 이전에는 활성 색이 `ink.900`이고 인디케이터가 탭 아이템 상단 4px 바였다 — 탭 선택 자체를 브랜드색(accent)으로 표시하는 것으로 원칙이 바뀌었다(4-1절의 기존 "진행과 선택은 accent, 화면 내부 액션을 위해 아낀다" 절제 원칙은 더 이상 하단 탭바에는 적용하지 않는다 — accent가 이제 "확정/브랜드" 상시색을 겸하기 때문, 0절 참고).
- 알림 탭은 안읽음 개수 배지(accent 원형, 9 초과 시 "9+")를 아이콘 우상단에 표시 — 기존 화면 헤더의 안읽음 배지 스타일을 좌표만 옮겨 재사용.
- 탭 아이템 높이 52px(이전 56px), 상단 패딩 8px 추가, `surface` 배경, 상단 `border` 1px, 탭 아이템은 5등분 flex로 각 영역 자체가 44px 이상 터치 타겟.

### 5-2. 탭 화면 vs 서브 화면

- **탭 화면**(탭바 5개 목적지 자체)은 "뒤로가기" 개념이 없다 — 헤더에 `‹ 뒤로` 버튼을 두지 않는다. 탭 전환 자체가 이동 수단이기 때문.
- **서브 화면**(탭 화면 안에서 더 들어간 화면 — 예: 설정 → 직원 관리, 고객 리스트 → 고객 예약 이력)은 기존 패턴대로 상단에 `‹ 이전 화면 이름` 뒤로가기를 유지한다.
- 설정 탭처럼 여러 서브 화면으로 갈라지는 목적지는 "메뉴 리스트 → 각 서브 화면" 2단 구조를 쓰고, 서브 화면 자체는 새 컴포넌트를 만들지 않고 기존 화면(직원 관리/서비스 관리 등)을 그대로 재사용한다.

## 6. 아이콘 세트 (2026-08-07 레지스트리로 갱신, 2026-08-10 lucide 전환 완료)

**✅ 2026-08-10 구현 완료**: `react-native-svg`/`lucide-react-native` 네이티브 링킹 블로커가 해소됐습니다(오민욱님이 `expo run:android`로 Dev Client 네이티브 빌드에 성공, 네이티브 모듈 추가 가능). 아래 레지스트리의 **모드 B/C 아이콘 전부(View 도형이었던 것)**와 **탭바 4개(홈/캘린더/알림/설정, 기존 텍스트 글리프)**를 `lucide-react-native`의 실제 SVG 컴포넌트로 교체했습니다 — 각 항목의 "향후 lucide명" 컬럼이 그대로 실제 구현이 됐습니다. `app/components/icons.tsx` 상단 주석에 세부 구현 노트(번들 크기 이슈로 배럴 대신 아이콘별 서브패스 import 사용, TypeScript 6.0.3 콜스택 이슈로 `npm run typecheck` 신설)가 있습니다.

**아직 전환하지 않은 것(이번 범위 밖, 설계 판단)**:
- **빈 상태(EmptyState) 대형 일러스트 3종**(`app/components/emptyIllustrations.tsx`) — 클립/그리드선/포인트 배지까지 있는 커스텀 라인아트라 레지스트리에 애초에 lucide 매핑이 없습니다. 단순 아이콘 1개로 대체하면 디자인이 후퇴하므로 이번 전환에서 제외했습니다. 원하면 별도 설계 검토(대형 일러스트를 유지할지, lucide 조합으로 재설계할지)가 필요합니다.
- **모드 A 중 탭바 이외**(체크/뒤로가기/더보기/추가, `EmptyState`의 calendar/notification/rating/broken-link 글리프, `StarRating`의 채워진 별) — 이번 요청 범위(탭바/설정 타일/빈 상태 아이콘/알림함 이벤트 아이콘)에 포함되지 않아 그대로 텍스트 글리프로 남아 있습니다.

실제 구현 단계 이전(2026-08-07~08-10)에는 **`lucide-react-native`**로 통일하는 것을 제안만 해뒀습니다. 이유: 트리쉐이킹 가능한 line-icon 세트로 React Native/Expo와 호환이 좋고, 무게감이 가벼워 이 시스템의 "따뜻하지만 과하지 않은" 톤과 잘 맞음(두껍고 채워진 아이콘보다 line 아이콘이 잉크 네이비/코럴 팔레트와 어울림). 아래 레지스트리는 그 시절 작성된 정본을 그대로 두되, 구현된 행은 "렌더" 컬럼에 실제 상태를 덧붙였습니다. 상세 도형 스펙(구현 이전 View 버전)·화면별 적용은 `outbox/design-icon-set-2026-08-07.md` 참고.

### 6-1. 표현 방식 3종

| 모드 | 용도 | 배경 | 크기 |
|---|---|---|---|
| A. 인라인 심볼 | 버튼/헤더/리스트 행 안 | 없음 | 16~24px |
| B. 빈 상태 히어로 아이콘 | 빈 상태 중앙(4-9절, 소형) | `neutralSurface` 원 72px | 28px |
| C. 원형 타일 아이콘 (2026-08-09) | 설정 메뉴 행 전용 | 항목별 파스텔 틴트(1-6절 `tileTint.*`) 원 44px | 20px |

**공통 규칙(A/B)**: 색이 고정되지 않은 일반 기호/도형만 쓰고, 색이 고정된 컬러 이모지(🏠📅😊🔔⚙️ 등)는 쓰지 않습니다 — 컬러 이모지는 `Text` 색 스타일(활성 `ink.900`/비활성 `ink.400`, B모드는 `ink.400` 고정)을 무시하고 자체 고정색으로 렌더링되어 활성/비활성·톤 표현이 깨집니다. 명확한 텍스트 글리프가 없는 경우(예: "고객"/"직원") `View` 도형 조합(원+반원 등 순수 배경색 도형)으로 만듭니다.

**모드 C만의 예외**: A/B와 달리 배경에 다색(파스텔 틴트)을 허용합니다 — 설정 메뉴는 "상태"가 아니라 순수 카테고리 내비게이션이라 1-2절의 "상태 배지는 통제된 팔레트만" 원칙 대상이 아니기 때문입니다. 단 신규 톤은 1-6절 표의 5개로 제한합니다. 상세: `outbox/design-settings-icons-2026-08-09.md`.

### 6-2. 레지스트리

| id | 의미 | 모드 | 렌더 | 색 | 향후 lucide명 | 사용처 |
|---|---|---|---|---|---|---|
| `home` | 홈 | A | ✅ 실제 SVG(`house`, `Home` 별칭) | `ink.400`→`ink.900` | `home` | 탭바 |
| `calendar` | 일정 | A/B | 탭바만 ✅ 실제 SVG(`calendar-days`) — 빈 상태(B)는 그대로 글리프 `▦` | `ink.400`→`ink.900` (A) / `ink.400` (B) | `calendar-days` | 탭바, 캘린더/홈 빈 상태 |
| `customer` | 고객(1인) | A/B | ✅ 실제 SVG(`user`, `CustomerIcon`) | `ink.400`→`ink.900` (A) / `ink.400` (B) | `user` | 탭바(`☺`에서 교체 완료), 고객 빈 상태 |
| `team` | 직원/팀 | B | ✅ 실제 SVG(`users`, `TeamIcon` — `filled` prop은 SVG `fill`로 재현) | `ink.400` | `users` | 직원관리/관리자대시보드 빈 상태, 설정 메뉴 "직원 관리" 타일 |
| `notification` | 알림 | A/B | 탭바만 ✅ 실제 SVG(`bell`) — 빈 상태(B)는 그대로 글리프 `◔` | `ink.400`→`ink.900` (A) / `ink.400` (B) | `bell` | 탭바, 알림함 빈 상태 |
| `settings` | 설정 | A | ✅ 실제 SVG(`settings`) | `ink.400`→`ink.900` | `settings` | 탭바 |
| `service` | 서비스 | B | ✅ 실제 SVG(`tag`, `ServiceIcon`) | `ink.400` | `tag` | 서비스 관리 빈 상태, 설정 메뉴 타일 |
| `payment` | 결제 | B | ✅ 실제 SVG(`credit-card`, `PaymentIcon`) | `ink.400` | `credit-card` | 결제 내역 빈 상태, 설정 메뉴 타일 |
| `no-data` | 지표 없음 | B | ✅ 실제 SVG(`chart-column`, `BarChart3` 별칭, `NoDataIcon`) | `ink.400` | `bar-chart-3` | 관리자 대시보드 빈 상태 |
| `rating` | 평점 | A | 설정 메뉴 타일만 ✅ 실제 SVG(`star`) — `StarRating`(리뷰 화면 별점 입력/표시)은 그대로 글리프 `★`/`☆` | 채움 `colors.rating`, 미채움 `ink.400` | `star` | 리뷰 화면, 설정 메뉴 "리뷰 관리" 타일 |
| `broken-link` | 무효 링크 | B | 글리프 `◌` (미전환) | `ink.400` | `link-2-off` | 리뷰 제출 무효 토큰 |
| `check` | 체크 | A | 글리프 `✓` (미전환) | 배경 `ink.900` 위 `surface` | `check` | 체크박스 |
| `back` | 뒤로가기 | A | 글리프 `‹` (미전환) | `ink.900` | `chevron-left` | 서브 화면 헤더 |
| `forward` | 더보기/이동 | A | 글리프 `›` (미전환) | `ink.400`~`ink.600` | `chevron-right` | 설정 메뉴 행, "모두 보기" |
| `add` | 추가 | A | 글리프 `+`(라벨 접두사, 미전환) | 버튼 배경 위 `surface` | `plus` | 추가 버튼 4곳 |

**설정 메뉴 행 아이콘 (모드 C, 2026-08-09 신규, 2026-08-10 SVG 전환 완료)** — 배경은 각 행 1-6절 `tileTint.*`, 아이콘 자체는 20px 라인(lucide 기본 stroke):

| id | 의미 | 렌더 | 향후 lucide명 |
|---|---|---|---|
| `shop-info` | 샵 정보 | ✅ 실제 SVG(`house`, `ShopInfoIcon`) | `home` |
| `sms` | 문자 자동발송 설정 | ✅ 실제 SVG(`message-circle`, `SmsIcon`) | `message-circle` |
| `subscription` | 구독 관리 | ✅ 실제 SVG(`crown`, `SubscriptionIcon`) | `crown` |
| `dashboard` | 관리자 대시보드 | ✅ 실제 SVG(`layout-grid`, `SettingsDashboardIcon`) | `layout-grid` |
| `version` | 버전 정보 | ✅ 실제 SVG(`info`, `VersionIcon`) | `info` |
| (재사용) | 리뷰/직원/서비스/결제 관리 | 기존 `rating`/`team`/`service`/`payment` 렌더를 그대로 재사용(전부 ✅ 실제 SVG), 색만 해당 행 `tileTint.*`로 교체 | 기존과 동일 |

**알림함 행 이벤트 아이콘 (2026-08-10 신규, 2026-08-10 SVG 전환 완료)** — 원 32px(`tileTint.*`/`statusColors` 계열 배경), 아이콘 16px. 상세: `outbox/design-notif-calendar-home-polish-2026-08-10.md` 1절.

| id | 의미 | 렌더 | 색 | 향후 lucide명 |
|---|---|---|---|---|
| `reminder` | 리마인드(3일전/1일전/당일) | ✅ 실제 SVG(`bell`, `ReminderBellIcon`) | `tileTint.violet` on `tileTint.violetBg` | `bell` |
| `cancelled-event` | 알림함 예약 취소 이벤트 | ✅ 실제 SVG(`ban`, `CancelledEventIcon`) | `ink.400` on `neutralSurface` (danger 아님, 1-1절 판단) | `ban` |
| (재사용) | 신규예약/확정/변경 | 그대로 글리프 `▦`/`✓`/`⇄` 재사용(미전환 — 알림함 이벤트 아이콘 중 이 3개는 애초에 `NotificationInboxScreen`이 텍스트 글리프로 구현했고, 이번 SVG 전환 범위는 View 도형이었던 `reminder`/`cancelled-event` 2개뿐이었음), 색만 `tileTint.blue`/`success`/`accent` | 색 토큰 재사용 | `calendar-days`/`check`/`repeat` |

- 카테고리 아이콘(골프레슨/피부관리/눈썹스튜디오/기타)은 현재 코드에 텍스트 라벨만 있어(이모지 사용 없음) 레지스트리에서 제외 — 실제로 아이콘화하게 되면 `lucide-react-native`에 업종을 직접 표현하는 아이콘이 마땅치 않을 수 있으므로 이 4개만 예외적으로 커스텀 라인 아이콘(SVG) 제작을 권장.
- `lucide-react-native` 정식 도입: **2026-08-10 완료** — `app/components/icons.tsx`/`BottomTabBar`/`SettingsIconTile`(`app/components/*.tsx`) 참고. 번들 크기(배럴 import 시 991KB→2.9MB 확인, 아이콘별 서브패스 import로 해결)와 TypeScript 콜스택 이슈(`npm run typecheck` 사용) 노트는 `app/components/icons.tsx` 상단 주석 참고.

---

## 7. 코드 제안 (Expo StyleSheet 상수)

**2026-08-26부터 이 절은 "제안"이 아니라 `app/theme/` 실제 파일의 요약입니다** — 토큰을 바꿀 때는 반드시 이 문서와 `app/theme/colors.ts` / `typography.ts` / `spacing.ts`를 함께 수정하세요. 전체 주석(변경 사유, 이전 값 등)은 실제 파일에 더 자세히 있습니다.

```ts
// app/theme/colors.ts (요약 — 전체 주석은 실제 파일 참고)
export const colors = {
  bg: '#F2F4F6',
  surface: '#FFFFFF',
  border: '#E5E8EB',
  ink900: '#191F28',
  ink600: '#4E5968',
  ink400: '#8B95A1',
  ink300: '#B0B8C1',
  accent: '#0F9B7E', // 브랜드 CTA + 확정 상태 (더 이상 "대기"를 겸하지 않음)
  accentTint: '#E6F5F1',
  success: '#0F9B7E', // accent와 동일값
  successTint: '#E6F5F1',
  warning: '#C97A1A', // 대기 / 초대중 / 체험 기간
  warningTint: '#FFF4E5',
  danger: '#F04452',
  dangerTint: '#FFEBEE',
  neutralSurface: '#F2F4F6', // bg와 동일값
  rating: '#C9962E',
  staff: ['#5B7FA6', '#8B6BA6', '#4A9B8F', '#9B8B4A', '#B06B8F'],
  customer: [
    { bg: '#E7EEF6', text: '#4C6B8A' },
    { bg: '#EAF0E7', text: '#5C7A52' },
    { bg: '#F0EAE4', text: '#8A7360' },
    { bg: '#E9EDF1', text: '#55636F' },
    { bg: '#F3E9EC', text: '#9C6B78' },
  ],
} as const;

export const statusColors = {
  pending: { bg: colors.warningTint, text: colors.warning },
  confirmed: { bg: colors.successTint, text: colors.success },
  cancelled: { bg: colors.neutralSurface, text: colors.ink400 },
  invited: { bg: colors.warningTint, text: colors.warning },
  active: { bg: colors.successTint, text: colors.success },
  revoked: { bg: colors.neutralSurface, text: colors.ink400 },
  changed: { bg: colors.warningTint, text: colors.warning },
} as const;

export const shadow = {
  card: {
    shadowColor: colors.ink900,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2, // Android
  },
} as const;
```

```ts
// app/theme/typography.ts (요약)
export const typography = {
  display: { fontSize: 20, fontWeight: '700', letterSpacing: -0.3, fontFamily: 'Pretendard-Bold' },
  title: { fontSize: 16, fontWeight: '700', fontFamily: 'Pretendard-Bold' },
  label: { fontSize: 14, fontWeight: '600', fontFamily: 'Pretendard-SemiBold' },
  body: { fontSize: 14, fontWeight: '400', fontFamily: 'Pretendard-Regular' },
  caption: { fontSize: 12, fontWeight: '400', fontFamily: 'Pretendard-Regular' },
  micro: { fontSize: 11, fontWeight: '400', fontFamily: 'Pretendard-Regular' },
} as const;

export const fontFamily = {
  regular: 'Pretendard-Regular',
  medium: 'Pretendard-Medium',
  semiBold: 'Pretendard-SemiBold',
  bold: 'Pretendard-Bold',
} as const;
```

```ts
// app/theme/spacing.ts (요약 — xs~xxl은 2026-08-26 이후에도 변경 없음)
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
} as const;

export const radius = {
  sm: 4,
  md: 10,
  lg: 14,
  xl: 16, // 2026-08-26 신규 — 패널형 카드
  pill: 20,
} as const;

export const minTouchTarget = 44;
```

기존 화면(`ShopOnboardingScreen`, `ReservationCalendarScreen`, `CustomerReservationRequestScreen`)의 하드코딩된 색상값을 토큰으로 치환하는 리팩토링은 여전히 진행형이며, 마이그레이션 상세는 `outbox/design-system-2026-07-29.md` 4절 참고. 2026-08-26 민트 팔레트 교체로 인한 영향 파일 목록(자동 반영 vs 수동 확인 필요)은 별도로 기록해 관리한다.
