// docs/design-system.md 3절 스페이싱/라운드/터치 타겟 토큰 그대로 이식.
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
} as const;

// 2026-08-26: "사장님 화면 (타임라인).dc.html" 시안 실측 — xs~xxl 기본 스페이싱 스케일은 시안의
// 개별 픽셀값(6/10/14 등)이 더 촘촘하지만, 이는 HTML 목업이 토큰 없이 자유값을 쓴 결과로 보여
// 기존 4/8/12/16/20/28 스케일 자체를 흔들 근거로 보지 않는다(구현 시 가장 가까운 토큰에 맞춘다).
// radius만 명확한 근거가 있다 — 시안 카드가 14px(컴팩트/타임라인 카드)와 16px(설정·요약 등
// 패널형 카드) 두 값을 섞어 쓰므로, 기존 lg(14)는 유지하고 xl(16)을 신설한다. pill(20)은 시안의
// 배지 radius(20px)와 정확히 일치해 변경 없음.
export const radius = {
  sm: 4,
  md: 10,
  lg: 14,
  xl: 16,
  pill: 20,
} as const;

export const minTouchTarget = 44;

// 시각 크기가 44px보다 작은 탭 요소(체크박스 등)의 hitSlop을 44px까지 넓히기 위한 공통 값.
export const touchHitSlop = { top: 12, bottom: 12, left: 12, right: 12 } as const;
