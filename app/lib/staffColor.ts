import { colors } from '../theme/colors';

// 직원 아바타 색/이니셜 헬퍼. 새 예약 폼 담당 직원 칩, 예약 카드 담당자 줄, 직원별 컬럼
// 캘린더(app/components/StaffColumnCalendar.tsx) 헤더가 모두 이 헬퍼로 색을 정한다 — 세 곳이
// 각자 색을 계산하면 어긋날 수 있어 하나로 좁힘(outbox/design-staff-column-calendar-2026-08-06.md 4절).
//
// 인덱스는 staffOptions 배열 순서(accepted_at 오름차순)를 그대로 쓴다 — 해제(revoke) 후 재초대로
// 순서가 바뀔 수 있다는 점은 알려진 트레이드오프이나, 컬럼 캘린더가 같은 배열 순서를 컬럼 순서로도
// 쓰므로 두 곳의 색이 항상 일치하려면 배열 순서 기반이 더 단순하다(직원별 컬럼 캘린더 설계 문서 채택).
export function getStaffColor(index: number): string {
  const palette = colors.staff;
  const safeIndex = ((index % palette.length) + palette.length) % palette.length;
  return palette[safeIndex];
}

export function getStaffInitial(name: string): string {
  const trimmed = name.trim();
  return trimmed.length > 0 ? trimmed.charAt(0).toUpperCase() : '?';
}

// 2026-08-26 신규 — 고객 아바타 색(theme/colors.ts customer[] 참고). 기존엔 고객 아바타가 항상
// ink.400 고정 단색이었으나(직원 팔레트와 혼동 방지 원칙, CustomerAvatar.tsx 기존 주석) 새 시안은
// 고객마다 다른 파스텔 톤을 쓴다. staffOptions 배열 순서 기반인 getStaffColor와 달리 고객은 배열
// 순서 개념이 없어(목록마다 다른 순서로 조회됨) 이름 문자열 해시로 팔레트 인덱스를 정하는 방식을
// 쓴다 — 같은 이름이면 화면이 달라져도 항상 같은 색이 나온다(완전한 유일성 보장은 아니지만,
// 장식적 구분색이라 이름이 같은 다른 고객이 같은 색을 공유해도 치명적이지 않다).
export function getCustomerColor(name: string): { bg: string; text: string } {
  const palette = colors.customer;
  let hash = 0;
  for (let i = 0; i < name.length; i += 1) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  return palette[hash % palette.length];
}
