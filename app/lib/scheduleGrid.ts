// 직원별 컬럼 캘린더(app/components/StaffColumnCalendar.tsx)의 시간축 계산 로직.
// outbox/design-staff-column-calendar-2026-08-06.md 1절: 09:00~21:00 30분 간격 24행이 제안값이자
// 하드코딩값이다(제품에 샵 영업시간 필드가 없음) — 실제 예약이 이 범위를 벗어나면 범위를 자동으로
// 넓히는 최소한의 방어 로직을 둔다(같은 문서 4절 권고).
export const GRID_SLOT_MINUTES = 30;
export const GRID_ROW_HEIGHT = 40;
export const GRID_DEFAULT_START_MINUTES = 9 * 60;
export const GRID_DEFAULT_END_MINUTES = 21 * 60;

export function minutesSinceMidnight(iso: string): number {
  const date = new Date(iso);
  return date.getHours() * 60 + date.getMinutes();
}

export function minutesToTimeLabel(minutes: number): string {
  const hh = String(Math.floor(minutes / 60)).padStart(2, '0');
  const mm = String(minutes % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

// 기본 09:00~21:00 범위를 예약 시작/종료 시각에 맞춰 시간 단위로 넓힌다(범위를 벗어나는 예약이
// 없으면 기본값 그대로).
export function computeGridRange(
  reservations: { start_at: string; end_at: string }[],
): { startMinutes: number; endMinutes: number } {
  let startMinutes = GRID_DEFAULT_START_MINUTES;
  let endMinutes = GRID_DEFAULT_END_MINUTES;

  reservations.forEach((reservation) => {
    const start = minutesSinceMidnight(reservation.start_at);
    const end = minutesSinceMidnight(reservation.end_at);
    if (start < startMinutes) startMinutes = Math.floor(start / 60) * 60;
    if (end > endMinutes) endMinutes = Math.ceil(end / 60) * 60;
  });

  return { startMinutes, endMinutes };
}

export function buildGridSlots(startMinutes: number, endMinutes: number): string[] {
  const slots: string[] = [];
  for (let minute = startMinutes; minute < endMinutes; minute += GRID_SLOT_MINUTES) {
    slots.push(minutesToTimeLabel(minute));
  }
  return slots;
}
