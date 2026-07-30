import { formatDateTimeRangeShort } from './date';
import { NotificationEventType, NotificationQueuePayload } from '../types/notification';

export const NOTIFICATION_EVENT_LABEL: Record<NotificationEventType, string> = {
  reservation_created: '신규 예약',
  reservation_confirmed: '예약 확정',
  reservation_changed: '일정 변경',
  reservation_cancelled: '예약 취소',
};

// 알림함 배지에 쓰는 색 톤 키(app/theme/colors.ts statusColors)로 매핑.
export const NOTIFICATION_EVENT_TONE: Record<NotificationEventType, 'pending' | 'confirmed' | 'cancelled' | 'changed'> = {
  reservation_created: 'pending',
  reservation_confirmed: 'confirmed',
  reservation_changed: 'changed',
  reservation_cancelled: 'cancelled',
};

// 옛 큐 레코드(0002 트리거 당시)는 service_name/customer_name이 없을 수 있어 사람이 읽을 수 있는 문구로
// 최대한 안전하게 조합한다.
export function formatNotificationMessage(
  eventType: NotificationEventType,
  payload: NotificationQueuePayload
): string {
  // customer_name/service_name이 모두 없으면(옛 레코드) "who" 자체를 생략해 "예약 예약이..." 같은
  // 중복 문구가 되지 않게 한다.
  const whoLabel = [payload.customer_name, payload.service_name].filter(Boolean).join(' · ');
  const who = whoLabel ? `${whoLabel} ` : '';

  if (
    eventType === 'reservation_changed' &&
    payload.previous_start_at &&
    payload.previous_end_at &&
    payload.start_at &&
    payload.end_at
  ) {
    const before = formatDateTimeRangeShort(payload.previous_start_at, payload.previous_end_at);
    const after = formatDateTimeRangeShort(payload.start_at, payload.end_at);
    return `${who}일정이 ${before} → ${after}로 변경됐어요.`;
  }

  if (payload.start_at && payload.end_at) {
    const timeRange = formatDateTimeRangeShort(payload.start_at, payload.end_at);
    if (eventType === 'reservation_created') return `${who}예약이 접수됐어요. (${timeRange})`;
    if (eventType === 'reservation_confirmed') return `${who}예약이 확정됐어요. (${timeRange})`;
    if (eventType === 'reservation_cancelled') return `${who}예약이 취소됐어요. (${timeRange})`;
  }

  return `${who}예약에 변경사항이 있어요.`;
}
