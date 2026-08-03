import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import { validateSmsTemplate } from '../lib/smsTemplate';
import {
  REMINDER_TIMING_ITEMS,
  SmsNotificationSettings,
  SmsNotificationSettingsRow,
  STATUS_MESSAGE_ITEMS,
  settingsFromRow,
} from '../types/smsSettings';

type LoadStatus = 'idle' | 'loading' | 'error';
type SaveStatus = 'idle' | 'submitting' | 'error';

export type SmsSettingsForm = Omit<SmsNotificationSettings, 'id' | 'shopId' | 'senderConsentAgreedAt'> & {
  senderConsentChecked: boolean;
};

function formFromSettings(settings: SmsNotificationSettings): SmsSettingsForm {
  const { id: _id, shopId: _shopId, senderConsentAgreedAt, ...rest } = settings;
  return { ...rest, senderConsentChecked: senderConsentAgreedAt !== null };
}

interface SmsSettingsState {
  settings: SmsNotificationSettings | null;
  form: SmsSettingsForm | null;
  loadStatus: LoadStatus;
  loadErrorMessage: string | null;
  saveStatus: SaveStatus;
  saveErrorMessage: string | null;
  expandedKey: string | null;

  load: (shopId: string) => Promise<void>;
  setExpandedKey: (key: string | null) => void;
  setField: <K extends keyof SmsSettingsForm>(field: K, value: SmsSettingsForm[K]) => void;
  save: (shopId: string) => Promise<void>;
}

export const useSmsSettingsStore = create<SmsSettingsState>((set, get) => ({
  settings: null,
  form: null,
  loadStatus: 'idle',
  loadErrorMessage: null,
  saveStatus: 'idle',
  saveErrorMessage: null,
  expandedKey: null,

  load: async (shopId) => {
    set({ loadStatus: 'loading', loadErrorMessage: null });
    try {
      const { data, error } = await supabase
        .from('sms_notification_settings')
        .select('*')
        .eq('shop_id', shopId)
        .maybeSingle();

      if (error) throw error;
      // 샵 생성 트리거(shops_create_default_sms_settings)가 항상 기본 행을 만들어두므로 정상 흐름에서는
      // data가 항상 존재한다. 없다면(이 마이그레이션 적용 전 데이터 등) 로딩 오류로 안내한다.
      if (!data) {
        set({
          loadStatus: 'error',
          loadErrorMessage: '문자 자동발송 설정을 찾을 수 없어요. 잠시 후 다시 시도해주세요.',
        });
        return;
      }

      const settings = settingsFromRow(data as SmsNotificationSettingsRow);
      set({
        settings,
        form: formFromSettings(settings),
        loadStatus: 'idle',
        loadErrorMessage: null,
        saveStatus: 'idle',
        saveErrorMessage: null,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : '설정을 불러오는 중 오류가 발생했습니다.';
      set({ loadStatus: 'error', loadErrorMessage: message });
    }
  },

  setExpandedKey: (key) => set((state) => ({ expandedKey: state.expandedKey === key ? null : key })),

  setField: (field, value) =>
    set((state) => (state.form ? { form: { ...state.form, [field]: value } } : state)),

  save: async (shopId) => {
    const { form } = get();
    if (!form) return;

    for (const item of [...REMINDER_TIMING_ITEMS, ...STATUS_MESSAGE_ITEMS]) {
      const error = validateSmsTemplate(
        item.label,
        form[item.templateField] as string,
        form[item.enabledField] as boolean
      );
      if (error) {
        set({ saveStatus: 'error', saveErrorMessage: error });
        return;
      }
    }

    const trimmedPhone = form.senderPhone.trim();
    if (trimmedPhone && !form.senderConsentChecked) {
      set({
        saveStatus: 'error',
        saveErrorMessage: '발신자 연락처를 저장하려면 개인정보 수집·이용 동의가 필요해요.',
      });
      return;
    }

    set({ saveStatus: 'submitting', saveErrorMessage: null });

    try {
      const existingAgreedAt = get().settings?.senderConsentAgreedAt ?? null;
      const senderConsentAgreedAt = trimmedPhone
        ? existingAgreedAt ?? new Date().toISOString()
        : null;

      const { data, error } = await supabase
        .from('sms_notification_settings')
        .update({
          reminder_3d_enabled: form.reminder3dEnabled,
          reminder_3d_template: form.reminder3dTemplate.trim(),
          reminder_1d_enabled: form.reminder1dEnabled,
          reminder_1d_template: form.reminder1dTemplate.trim(),
          reminder_dayof_enabled: form.reminderDayofEnabled,
          reminder_dayof_template: form.reminderDayofTemplate.trim(),
          status_confirmed_enabled: form.statusConfirmedEnabled,
          status_confirmed_template: form.statusConfirmedTemplate.trim(),
          status_changed_enabled: form.statusChangedEnabled,
          status_changed_template: form.statusChangedTemplate.trim(),
          status_cancelled_enabled: form.statusCancelledEnabled,
          status_cancelled_template: form.statusCancelledTemplate.trim(),
          sender_name: form.senderName.trim() || null,
          sender_phone: trimmedPhone || null,
          sender_consent_agreed_at: senderConsentAgreedAt,
        })
        .eq('shop_id', shopId)
        .select('*')
        .single();

      if (error) throw error;

      const settings = settingsFromRow(data as SmsNotificationSettingsRow);
      set({
        settings,
        form: formFromSettings(settings),
        saveStatus: 'idle',
        saveErrorMessage: null,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : '설정 저장 중 오류가 발생했습니다.';
      set({ saveStatus: 'error', saveErrorMessage: message });
    }
  },
}));
