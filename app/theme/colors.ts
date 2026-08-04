// docs/design-system.md 1절 컬러 토큰 그대로 이식. 토큰을 바꿀 때는 두 문서를 함께 수정한다.
export const colors = {
  bg: '#FBF9F6',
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
