export type ReservationStatus = 'pending' | 'confirmed' | 'cancelled';

export interface ReservationStatusOption {
  value: ReservationStatus;
  label: string;
}

export const RESERVATION_STATUS_OPTIONS: ReservationStatusOption[] = [
  { value: 'pending', label: '대기' },
  { value: 'confirmed', label: '확정' },
  { value: 'cancelled', label: '취소' },
];

export interface Reservation {
  id: string;
  shop_id: string;
  customer_name: string;
  customer_phone: string | null;
  service_name: string;
  start_at: string;
  end_at: string;
  status: ReservationStatus;
  memo: string | null;
  created_at: string;
  updated_at: string;
}

export interface ReservationFormInput {
  customerName: string;
  customerPhone: string;
  serviceName: string;
  startTime: string;
  durationMinutes: number;
  memo: string;
}

export interface DurationOption {
  minutes: number;
  label: string;
}

export const DURATION_OPTIONS: DurationOption[] = [
  { minutes: 30, label: '30분' },
  { minutes: 60, label: '1시간' },
  { minutes: 90, label: '1시간 30분' },
  { minutes: 120, label: '2시간' },
];
