export type NotificationEventType =
  | 'reservation_created'
  | 'reservation_confirmed'
  | 'reservation_changed'
  | 'reservation_cancelled';

// notification_queue.payload (jsonb) — 0002 트리거가 최초로 만들었을 당시엔 start_at/end_at만 있었으므로
// 옛 레코드는 service_name/customer_name이 없을 수 있다. 소비자 쪽에서 optional로 다뤄야 한다.
export interface NotificationQueuePayload {
  status?: string;
  start_at?: string;
  end_at?: string;
  previous_start_at?: string;
  previous_end_at?: string;
  service_name?: string;
  customer_name?: string;
  staff_id?: string | null;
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
export interface NotificationInboxItem {
  id: string;
  eventType: NotificationEventType;
  message: string;
  createdAt: string;
}
