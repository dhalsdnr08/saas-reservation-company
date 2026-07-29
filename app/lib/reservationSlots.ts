import { combineDateAndTime } from './date';
import { ReservationSlot } from '../types/reservation';

// 샵 영업시간 컬럼이 아직 스키마에 없어 임시 상수로 처리 (design outbox 07-28 참고, 후속 백로그로 별도 등록 필요)
export const BUSINESS_OPEN_MINUTES = 9 * 60; // 09:00
export const BUSINESS_CLOSE_MINUTES = 20 * 60; // 20:00
export const SLOT_STEP_MINUTES = 30;

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export function minutesToTime(totalMinutes: number): string {
  const hh = Math.floor(totalMinutes / 60);
  const mm = totalMinutes % 60;
  return `${pad2(hh)}:${pad2(mm)}`;
}

export interface TimeSlotOption {
  time: string;
  disabled: boolean;
}

export function buildTimeSlotOptions(
  slots: ReservationSlot[],
  selectedDate: string,
  durationMinutes: number
): TimeSlotOption[] {
  const options: TimeSlotOption[] = [];
  const lastStart = BUSINESS_CLOSE_MINUTES - durationMinutes;

  for (let minutes = BUSINESS_OPEN_MINUTES; minutes <= lastStart; minutes += SLOT_STEP_MINUTES) {
    const time = minutesToTime(minutes);
    const start = combineDateAndTime(selectedDate, time);
    const end = new Date(start.getTime() + durationMinutes * 60 * 1000);

    const disabled = slots.some((slot) => {
      const slotStart = new Date(slot.start_at);
      const slotEnd = new Date(slot.end_at);
      return start < slotEnd && end > slotStart;
    });

    options.push({ time, disabled });
  }

  return options;
}
