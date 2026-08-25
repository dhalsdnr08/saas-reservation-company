// docs/design-system.md 1절 컬러 토큰 그대로 이식. 토큰을 바꿀 때는 두 문서를 함께 수정한다.
//
// 2026-08-26 전면 교체: Claude Design 프로젝트 "다중 업종 예약 상세 화면" ·
// "사장님 화면 (타임라인).dc.html" 시안을 앱 전체 기본 디자인 시스템으로 채택 —
// 기존 웜 코럴(#FF8A3D) 팔레트를 폐기하고 민트그린(#0F9B7E) 기반으로 전면 교체한다.
// 값 옆 주석의 "이전"은 폐기된 구 팔레트 값이며 참고용으로만 남긴다.
export const colors = {
  bg: '#F2F4F6', // 이전 #F1EEE6
  surface: '#FFFFFF',
  border: '#E5E8EB', // 이전 #E4E1DA
  ink900: '#191F28', // 이전 #1B1F3B
  ink600: '#4E5968', // 이전 #4A4E68
  ink400: '#8B95A1', // 이전 #8A8D9E
  // 신규 4단계 — 비활성 점/화살표(›)/빈 시간 캡션처럼 ink.400보다 한 단계 더 옅은 중립톤이
  // 새 시안에 반복 등장해 추가한다(예: 타임라인 빈 슬롯 점선 점, 리스트 행 chevron).
  ink300: '#B0B8C1',
  // 브랜드 accent. 기존 팔레트에서는 "대기 상태 + CTA 강조"를 겸했지만, 새 시안은 accent(민트)를
  // "확정 상태 + 브랜드 CTA(FAB·활성 탭·선택 상태)"로 쓰고, 대기 상태는 별도 warning 톤을 쓴다
  // (아래 warning 참고, 1-2절 매핑도 이에 맞춰 갱신). 화면별 코드에서 직접 accent를 참조하며
  // "대기/주목" 의미로 쓰던 곳은 이제 값이 틀려지므로 개별 화면 리팩토링 시 warning으로 교체해야
  // 한다 — 영향 파일 목록은 2026-08-26 토큰 교체 작업 기록 참고.
  accent: '#0F9B7E', // 이전 #FF8A3D
  accentTint: '#E6F5F1', // 이전 #FFF3E9
  // 새 시안은 "확정" 상태에 accent와 동일한 민트를 쓴다(더 이상 별도 그린 계열이 아님).
  // 값을 accent와 동일하게 맞춰 statusColors.confirmed 등 기존 success 참조 코드를 그대로 둔다.
  success: '#0F9B7E', // 이전 #3E8E5C
  successTint: '#E6F5F1', // 이전 #EAF6EE
  // 신규 — "대기/초대중/체험기간"처럼 브랜드색(accent)과 분리된 별도 주목색이 필요해졌다.
  // 기존에는 이 의미를 accent가 겸했다(위 accent 주석 참고).
  warning: '#C97A1A',
  warningTint: '#FFF4E5',
  danger: '#F04452', // 이전 #D64545 — 시스템 에러 + 결제 실패 전용(1-1절 원칙 유지)
  dangerTint: '#FFEBEE', // 이전 #FDECEC
  // 새 시안은 취소 등 중립 배지 배경에 화면 배경(bg)과 동일한 값을 쓴다(#F2F4F6) — 이전처럼
  // bg와 다른 명도를 둬 카드를 띄우는 대신, 카드 대비는 surface(흰색) + shadow.card만으로 낸다.
  neutralSurface: '#F2F4F6', // 이전 #F1F0EC
  // 리뷰/평점(백로그 11번) 전용 톤. 새 시안에 리뷰 화면이 포함돼 있지 않아 변경 근거가 없으므로
  // 기존 값을 그대로 유지한다.
  rating: '#C9962E',
  // 직원 구분용 아바타 컬러 팔레트. 새 시안에도 직원별 색상 구분 화면(예: 다인 타임라인)이 있지만
  // 색상표 자체는 제시되지 않아(직원명 탭만 노출) 근거 없이 바꾸지 않고 기존 값을 유지한다.
  staff: ['#5B7FA6', '#8B6BA6', '#4A9B8F', '#9B8B4A', '#B06B8F'],
  // 신규 — 새 시안의 고객 아바타는 이제 인물마다 다른 파스텔 톤을 쓴다(기존에는 CustomerAvatar.tsx가
  // ink.400 고정 단색만 썼다 — "고객은 팔레트를 쓰지 않는다"는 기존 원칙 자체가 이번 시안에서
  // 뒤집힌 것). 값만 먼저 반영해두고, CustomerAvatar.tsx의 색 선택 로직 변경은 컴포넌트 작업
  // 단계(홈/캘린더 화면 재작업)에서 함께 처리한다 — 지금은 미사용 토큰.
  customer: [
    { bg: '#E7EEF6', text: '#4C6B8A' },
    { bg: '#EAF0E7', text: '#5C7A52' },
    { bg: '#F0EAE4', text: '#8A7360' },
    { bg: '#E9EDF1', text: '#55636F' },
    { bg: '#F3E9EC', text: '#9C6B78' },
  ],
} as const;

// 설정 메뉴 행 아이콘(모드 C, "원형 타일") 전용 파스텔 틴트(docs/design-system.md 1-6절,
// outbox/design-settings-icons-2026-08-09.md 2절). 새 시안의 설정 화면(L-07)은 아이콘 타일 없이
// 텍스트 행만 쓰는 것으로 보이지만, 설정 화면 자체는 아직 재작업 대상이 아니라 기존 값을
// 그대로 유지한다 — 설정 화면 작업 시 이 톤을 계속 쓸지 재검토 필요.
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
// 2026-08-26: pending/invited/changed을 accent(민트, 이제 "확정/브랜드" 의미)에서 신규 warning
// 톤으로 재매핑 — 새 시안에서 대기 상태는 브랜드색과 분리된 별도 주목색을 쓰기 때문.
export const statusColors = {
  pending: { bg: colors.warningTint, text: colors.warning },
  confirmed: { bg: colors.successTint, text: colors.success },
  cancelled: { bg: colors.neutralSurface, text: colors.ink400 },
  invited: { bg: colors.warningTint, text: colors.warning },
  active: { bg: colors.successTint, text: colors.success },
  revoked: { bg: colors.neutralSurface, text: colors.ink400 },
  // 알림함(NotificationInboxScreen)의 "일정 변경" 이벤트 배지 전용 톤. pending과 동일하게
  // "주목이 필요한 변화"로 취급해 이제는 accent 대신 warning 톤을 쓴다(위 accent 주석 참고).
  changed: { bg: colors.warningTint, text: colors.warning },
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
