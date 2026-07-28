export type ReservationStatus = 'pending' | 'confirmed' | 'cancelled';

export interface Reservation {
  id: string;
  shop_id: string;
  customer_name: string;
  customer_phone: string | null;
  start_at: string;
  end_at: string;
  status: ReservationStatus;
  memo: string | null;
  created_at: string;
  updated_at: string;
}

export interface ReservationInput {
  customer_name: string;
  customer_phone: string;
  date: string;
  time: string;
  durationMinutes: number;
  memo: string;
}
