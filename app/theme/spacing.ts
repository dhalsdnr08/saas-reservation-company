// docs/design-system.md 3절 스페이싱/라운드/터치 타겟 토큰 그대로 이식.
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
  pill: 20,
} as const;

export const minTouchTarget = 44;

// 시각 크기가 44px보다 작은 탭 요소(체크박스 등)의 hitSlop을 44px까지 넓히기 위한 공통 값.
export const touchHitSlop = { top: 12, bottom: 12, left: 12, right: 12 } as const;
