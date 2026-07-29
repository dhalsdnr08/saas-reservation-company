import { create } from 'zustand';
import { ensureAppSession } from '../lib/session';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { StaffInviteAcceptResult } from '../types/staff';

type AcceptStatus = 'idle' | 'submitting' | 'success' | 'error';

const INVITE_NOT_FOUND_MESSAGE =
  '유효하지 않거나 이미 사용된 초대 링크입니다. 사장님께 새 초대 링크를 요청해주세요.';

interface StaffInviteAcceptState {
  agreedToPrivacy: boolean;
  status: AcceptStatus;
  errorMessage: string | null;
  result: StaffInviteAcceptResult | null;
  setAgreedToPrivacy: (value: boolean) => void;
  acceptInvite: (inviteCode: string) => Promise<void>;
}

export const useStaffInviteAcceptStore = create<StaffInviteAcceptState>((set, get) => ({
  agreedToPrivacy: false,
  status: 'idle',
  errorMessage: null,
  result: null,

  setAgreedToPrivacy: (value) => set({ agreedToPrivacy: value }),

  acceptInvite: async (inviteCode) => {
    if (!get().agreedToPrivacy) {
      set({ status: 'error', errorMessage: '개인정보 수집·이용에 동의해주세요.' });
      return;
    }

    if (!isSupabaseConfigured) {
      set({
        status: 'error',
        errorMessage: 'Supabase 연결 정보가 설정되지 않았습니다. .env의 EXPO_PUBLIC_SUPABASE_URL / ANON_KEY를 확인해주세요.',
      });
      return;
    }

    set({ status: 'submitting', errorMessage: null });

    try {
      await ensureAppSession();

      const { data, error } = await supabase
        .rpc('accept_staff_invite', { p_invite_code: inviteCode })
        .maybeSingle();

      if (error) {
        if (error.message.includes('INVITE_NOT_FOUND')) {
          set({ status: 'error', errorMessage: INVITE_NOT_FOUND_MESSAGE });
          return;
        }
        throw error;
      }

      if (!data) {
        set({ status: 'error', errorMessage: INVITE_NOT_FOUND_MESSAGE });
        return;
      }

      set({ status: 'success', result: data as StaffInviteAcceptResult, errorMessage: null });
    } catch (err) {
      const message = err instanceof Error ? err.message : '초대 수락 중 오류가 발생했습니다.';
      set({ status: 'error', errorMessage: message });
    }
  },
}));
