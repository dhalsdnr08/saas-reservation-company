// docs/design-system.md 1절 컬러 토큰 그대로 이식. 토큰을 바꿀 때는 두 문서를 함께 수정한다.
export const colors = {
  bg: '#F1EEE6', // 2026-08-08 조정 (이전 #FBF9F6) — 백로그 14-1, docs/design-system.md 1-5절
  surface: '#FFFFFF',
  border: '#E4E1DA',
  ink900: '#1B1F3B',
  ink600: '#4A4E68',
  ink400: '#8A8D9E',
  accent: '#FF8A3D',
  accentTint: '#FFF3E9',
  success: '#3E8E5C',
  successTint: '#EAF6EE',
  danger: '#D64545',
  dangerTint: '#FDECEC',
  neutralSurface: '#F1F0EC',
  // 리뷰/평점(백로그 11번) 전용 톤. 상태(대기/확정/취소)도 CTA도 아닌 "사용자가 남긴 평가"라
  // accent와는 색상환에서 떨어진 딥 앰버를 별도로 둔다(outbox/design-reviews-2026-08-02.md 1절).
  rating: '#C9962E',
  // 직원 구분용 아바타 컬러 팔레트(outbox/design-staff-management-2026-07-30.md 1절 최초 정의,
  // 상태색 계열과 겹치지 않는 차분한 색만 사용). staffOptions 배열 순서로 인덱싱하고,
  // 5명 초과 시 순환 재사용한다(app/lib/staffColor.ts). 새 예약 폼의 담당 직원 칩, 예약 카드
  // 담당자 줄, 직원별 컬럼 캘린더(docs/design-system.md 4-8절) 헤더에서 공통으로 재사용한다.
  staff: ['#5B7FA6', '#8B6BA6', '#4A9B8F', '#9B8B4A', '#B06B8F'],
} as const;

// 설정 메뉴 행 아이콘(모드 C, "원형 타일") 전용 파스텔 틴트(docs/design-system.md 1-6절,
// outbox/design-settings-icons-2026-08-09.md 2절). 1-2절 상태 배지 팔레트와 달리 "상태"가 아닌
// 순수 카테고리 장식색이라 별도로 관리하고, 색이 무한정 늘어나지 않도록 5개로 제한한다.
export const tileTint = {
  blueBg: '#E7EEFB',
  blue: '#4C6FA0',
  violetBg: '#EFEAF7',
  violet: '#8467B0',
  pinkBg: '#FBEAF0',
  pink: '#C15E86',
  tealBg: '#E6F4F1',
  teal: '#3D8E82',
  peachBg: '#FDEEE3',
  peach: '#D97D3D',
  ratingBg: '#F7EFDC',
} as const;

// 예약 상태 배지 공통 매핑 (docs/design-system.md 1-2절).
// danger는 시스템 에러 전용 — 취소(cancelled)는 정상적인 상태 변화이므로 neutralSurface/ink400을 쓴다.
// 직원 상태(invited/active/revoked)도 같은 원칙: revoked는 정상적인 관리 조치이지 에러가 아니므로 중립색을 쓴다.
export const statusColors = {
  pending: { bg: colors.accentTint, text: colors.accent },
  confirmed: { bg: colors.successTint, text: colors.success },
  cancelled: { bg: colors.neutralSurface, text: colors.ink400 },
  invited: { bg: colors.accentTint, text: colors.accent },
  active: { bg: colors.successTint, text: colors.success },
  revoked: { bg: colors.neutralSurface, text: colors.ink400 },
  // 알림함(NotificationInboxScreen)의 "일정 변경" 이벤트 배지 전용 톤. pending과 동일하게
  // "주목이 필요한 변화"로 취급해 accent 톤을 재사용한다.
  changed: { bg: colors.accentTint, text: colors.accent },
} as const;

// 백로그 14-1(배경/카드 대비 강화, 2026-08-08) — surface(흰색) 카드 전용 그림자.
// neutralSurface 배경 카드(지표 칩 등)에는 적용하지 않는다(docs/design-system.md 1-5절).
// 순검정(#000) 대신 ink900을 그림자 색으로 써서 브랜드 톤(1-3절)과 일관되게 유지한다.
export const shadow = {
  card: {
    shadowColor: colors.ink900,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2, // Android
  },
} as const;
