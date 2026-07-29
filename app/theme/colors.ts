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
} as const;

// 예약 상태 배지 공통 매핑 (docs/design-system.md 1-2절).
// danger는 시스템 에러 전용 — 취소(cancelled)는 정상적인 상태 변화이므로 neutralSurface/ink400을 쓴다.
export const statusColors = {
  pending: { bg: colors.accentTint, text: colors.accent },
  confirmed: { bg: colors.successTint, text: colors.success },
  cancelled: { bg: colors.neutralSurface, text: colors.ink400 },
} as const;
