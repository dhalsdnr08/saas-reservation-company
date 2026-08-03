// sms_notification_settings 테이블(마이그레이션 0009)의 클라이언트 표현. 샵당 1행이며 화면 전체가
// 하나의 폼으로 저장된다(outbox/design-ia-navigation-2026-07-31.md 6절 "저장 단위를 쪼개지 않는다").
export interface SmsNotificationSettings {
  id: string;
  shopId: string;
  reminder3dEnabled: boolean;
  reminder3dTemplate: string;
  reminder1dEnabled: boolean;
  reminder1dTemplate: string;
  reminderDayofEnabled: boolean;
  reminderDayofTemplate: string;
  statusConfirmedEnabled: boolean;
  statusConfirmedTemplate: string;
  statusChangedEnabled: boolean;
  statusChangedTemplate: string;
  statusCancelledEnabled: boolean;
  statusCancelledTemplate: string;
  senderName: string;
  senderPhone: string;
  senderConsentAgreedAt: string | null;
}

// Supabase가 돌려주는 원본 행(snake_case).
export interface SmsNotificationSettingsRow {
  id: string;
  shop_id: string;
  reminder_3d_enabled: boolean;
  reminder_3d_template: string;
  reminder_1d_enabled: boolean;
  reminder_1d_template: string;
  reminder_dayof_enabled: boolean;
  reminder_dayof_template: string;
  status_confirmed_enabled: boolean;
  status_confirmed_template: string;
  status_changed_enabled: boolean;
  status_changed_template: string;
  status_cancelled_enabled: boolean;
  status_cancelled_template: string;
  sender_name: string | null;
  sender_phone: string | null;
  sender_consent_agreed_at: string | null;
}

export function settingsFromRow(row: SmsNotificationSettingsRow): SmsNotificationSettings {
  return {
    id: row.id,
    shopId: row.shop_id,
    reminder3dEnabled: row.reminder_3d_enabled,
    reminder3dTemplate: row.reminder_3d_template,
    reminder1dEnabled: row.reminder_1d_enabled,
    reminder1dTemplate: row.reminder_1d_template,
    reminderDayofEnabled: row.reminder_dayof_enabled,
    reminderDayofTemplate: row.reminder_dayof_template,
    statusConfirmedEnabled: row.status_confirmed_enabled,
    statusConfirmedTemplate: row.status_confirmed_template,
    statusChangedEnabled: row.status_changed_enabled,
    statusChangedTemplate: row.status_changed_template,
    statusCancelledEnabled: row.status_cancelled_enabled,
    statusCancelledTemplate: row.status_cancelled_template,
    senderName: row.sender_name ?? '',
    senderPhone: row.sender_phone ?? '',
    senderConsentAgreedAt: row.sender_consent_agreed_at,
  };
}

// SmsNotificationSettings와 SmsSettingsForm(useSmsSettingsStore) 양쪽 모두에 공통으로 존재하는
// 활성화/문구 필드만 좁힌 타입. id/shopId/senderConsentAgreedAt처럼 폼에 없는 필드는 제외한다.
export type SmsTemplateFieldKey =
  | 'reminder3dEnabled'
  | 'reminder3dTemplate'
  | 'reminder1dEnabled'
  | 'reminder1dTemplate'
  | 'reminderDayofEnabled'
  | 'reminderDayofTemplate'
  | 'statusConfirmedEnabled'
  | 'statusConfirmedTemplate'
  | 'statusChangedEnabled'
  | 'statusChangedTemplate'
  | 'statusCancelledEnabled'
  | 'statusCancelledTemplate';

interface TemplateFieldMeta {
  key: 'reminder3d' | 'reminder1d' | 'reminderDayof' | 'statusConfirmed' | 'statusChanged' | 'statusCancelled';
  label: string;
  enabledField: SmsTemplateFieldKey;
  templateField: SmsTemplateFieldKey;
}

// 화면에서 반복 렌더링할 6개 행의 메타데이터 (라벨 + 폼 필드 매핑).
export const REMINDER_TIMING_ITEMS: TemplateFieldMeta[] = [
  { key: 'reminder3d', label: '예약 3일 전', enabledField: 'reminder3dEnabled', templateField: 'reminder3dTemplate' },
  { key: 'reminder1d', label: '예약 1일 전', enabledField: 'reminder1dEnabled', templateField: 'reminder1dTemplate' },
  {
    key: 'reminderDayof',
    label: '예약 당일 (2시간 전)',
    enabledField: 'reminderDayofEnabled',
    templateField: 'reminderDayofTemplate',
  },
];

export const STATUS_MESSAGE_ITEMS: TemplateFieldMeta[] = [
  {
    key: 'statusConfirmed',
    label: '예약 확정',
    enabledField: 'statusConfirmedEnabled',
    templateField: 'statusConfirmedTemplate',
  },
  {
    key: 'statusChanged',
    label: '예약 변경',
    enabledField: 'statusChangedEnabled',
    templateField: 'statusChangedTemplate',
  },
  {
    key: 'statusCancelled',
    label: '예약 취소',
    enabledField: 'statusCancelledEnabled',
    templateField: 'statusCancelledTemplate',
  },
];
