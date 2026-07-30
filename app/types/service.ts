export interface Service {
  id: string;
  shop_id: string;
  name: string;
  price: number;
  duration_minutes: number;
  active: boolean;
  created_at: string;
  updated_at: string;
}

// 고객용 예약 신청 화면(public_shop_services 뷰)에서 조회하는 공개 서비스 정보.
export interface PublicService {
  id: string;
  shop_id: string;
  name: string;
  price: number;
  duration_minutes: number;
}

export interface ServiceFormInput {
  name: string;
  price: string;
  durationMinutes: number;
}

export const SERVICE_DURATION_PRESETS = [30, 60, 90, 120];
