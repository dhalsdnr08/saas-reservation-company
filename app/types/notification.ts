export type NotificationEventType =
  | 'reservation_created'
  | 'reservation_confirmed'
  | 'reservation_changed'
  | 'reservation_cancelled'
  | 'reminder_3d'
  | 'reminder_1d'
  | 'reminder_dayof';

// notification_queue.payload (jsonb) — 0002 트리거가 최초로 만들었을 당시엔 start_at/end_at만 있었으므로
// 옛 레코드는 service_name/customer_name이 없을 수 있다. 소비자 쪽에서 optional로 다뤄야 한다.
// message: 0009부터 서버(DB 함수)가 샵의 sms_notification_settings 문구를 변수 치환해 미리 렌더링한 최종
// 문구. 있으면 그대로 쓰고, 없는 옛 레코드는 formatNotificationMessage의 기존 규칙 기반 조합으로 폴백한다.
export interface NotificationQueuePayload {
  status?: string;
  start_at?: string;
  end_at?: string;
  previous_start_at?: string;
  previous_end_at?: string;
  service_name?: string;
  customer_name?: string;
  staff_id?: string | null;
  message?: string;
}

// claim_notification_batch RPC가 반환하는 notification_queue 행.
export interface ClaimedNotificationRow {
  id: string;
  shop_id: string;
  reservation_id: string;
  event_type: NotificationEventType;
  payload: NotificationQueuePayload;
  status: string;
  attempt_count: number;
  created_at: string;
}

// 소비 후 알림함에 표시할 형태로 가공한 항목 (앱 로컬 상태, DB에 저장하지 않음).
// status: 처리 결과(성공/실패) — AC2 "인앱 알림함에 처리 결과(성공/실패)가 기록된다"에 따라 실패도 노출한다.
export interface NotificationInboxItem {
  id: string;
  eventType: NotificationEventType;
  message: string;
  createdAt: string;
  status: 'sent' | 'failed';
  errorMessage?: string;
}
