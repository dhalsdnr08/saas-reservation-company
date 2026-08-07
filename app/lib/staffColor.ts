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
