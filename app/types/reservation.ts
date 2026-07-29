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

export type CustomerConsentSource = 'operator_entry' | 'self_service';

export interface Reservation {
  id: string;
  shop_id: string;
  staff_id: string | null;
  customer_name: string;
  customer_phone: string | null;
  service_name: string;
  start_at: string;
  end_at: string;
  status: ReservationStatus;
  memo: string | null;
  customer_consent_source: CustomerConsentSource | null;
  customer_consented_at: string | null;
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
  staffId: string | null;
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

// 고객용 예약 신청 화면에서 조회하는 공개 슬롯 정보 (개인정보 컬럼 제외, public_reservation_slots 뷰 대응)
export interface ReservationSlot {
  shop_id: string;
  start_at: string;
  end_at: string;
  status: ReservationStatus;
}

export interface CustomerReservationFormInput {
  serviceName: string;
  durationMinutes: number;
  customerName: string;
  customerPhone: string;
  memo: string;
}
