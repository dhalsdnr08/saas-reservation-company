import { formatDateTimeRangeShort } from './date';
import { NotificationEventType, NotificationQueuePayload } from '../types/notification';
import { colors, tileTint } from '../theme/colors';

export const NOTIFICATION_EVENT_LABEL: Record<NotificationEventType, string> = {
  reservation_created: '신규 예약',
  reservation_confirmed: '예약 확정',
  reservation_changed: '일정 변경',
  reservation_cancelled: '예약 취소',
  reminder_3d: '리마인드(3일 전)',
  reminder_1d: '리마인드(1일 전)',
  reminder_dayof: '리마인드(당일)',
};

// 알림함 배지에 쓰는 색 톤 키(app/theme/colors.ts statusColors)로 매핑.
export const NOTIFICATION_EVENT_TONE: Record<NotificationEventType, 'pending' | 'confirmed' | 'cancelled' | 'changed'> = {
  reservation_created: 'pending',
  reservation_confirmed: 'confirmed',
  reservation_changed: 'changed',
  reservation_cancelled: 'cancelled',
  reminder_3d: 'pending',
  reminder_1d: 'pending',
  reminder_dayof: 'pending',
};

// 알림함 행 왼쪽 원형 아이콘의 배경/아이콘 색(outbox/design-notif-calendar-home-polish-2026-08-10.md
// 1-2절). 위 배지 톤(NOTIFICATION_EVENT_TONE)과는 별도 축 — 배지는 "상태"를, 이 아이콘은 "이벤트 종류"를
// 나타내므로 둘이 항상 같은 색일 필요는 없다(취소가 대표 사례: 배지는 중립, 아이콘도 중립으로 일치시켰지만
// 신규예약/리마인드는 배지=accent 고정인 반면 아이콘은 이벤트 구분을 위해 blue/violet을 쓴다).
// 신규 색 토큰은 0개 — 전부 기존 tileTint(설정 메뉴 타일 전용에서 알림함까지 쓰임 확장, docs/design-system.md
// 1-6절)와 statusColors 계열 재사용.
export const NOTIFICATION_EVENT_ICON_TONE: Record<NotificationEventType, { bg: string; color: string }> = {
  reservation_created: { bg: tileTint.blueBg, color: tileTint.blue },
  reservation_confirmed: { bg: colors.successTint, color: colors.success },
  // 2026-08-26 — accent가 더 이상 "주목" 의미를 겸하지 않아 warning으로 교체(theme/colors.ts 참고).
  reservation_changed: { bg: colors.warningTint, color: colors.warning },
  reservation_cancelled: { bg: colors.neutralSurface, color: colors.ink400 },
  reminder_3d: { bg: tileTint.violetBg, color: tileTint.violet },
  reminder_1d: { bg: tileTint.violetBg, color: tileTint.violet },
  reminder_dayof: { bg: tileTint.violetBg, color: tileTint.violet },
};

// 옛 큐 레코드(0002 트리거 당시)는 service_name/customer_name이 없을 수 있어 사람이 읽을 수 있는 문구로
// 최대한 안전하게 조합한다.
export function formatNotificationMessage(
  eventType: NotificationEventType,
  payload: NotificationQueuePayload
): string {
  // 0009부터 서버가 샵의 문자 자동발송 설정 문구를 변수 치환해 payload.message로 미리 렌더링해 보낸다.
  // 있으면 그대로 쓴다(오너가 저장한 문구가 실제로 반영되도록) — 아래의 하드코딩된 기본 문구 조합은
  // message가 없는 옛 레코드(리마인드 도입 이전)를 위한 폴백이다.
  if (payload.message) return payload.message;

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
