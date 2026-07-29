import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import { Staff, StaffInviteFormInput } from '../types/staff';

type ListStatus = 'idle' | 'loading' | 'error';
type FormStatus = 'idle' | 'submitting' | 'error';

const initialForm: StaffInviteFormInput = { name: '', phone: '' };

interface StaffManagementState {
  staff: Staff[];
  listStatus: ListStatus;
  listErrorMessage: string | null;
  formVisible: boolean;
  form: StaffInviteFormInput;
  formStatus: FormStatus;
  formErrorMessage: string | null;
  actionPendingId: string | null;

  fetchStaff: (shopId: string) => Promise<void>;
  toggleForm: () => void;
  setFormField: <K extends keyof StaffInviteFormInput>(field: K, value: StaffInviteFormInput[K]) => void;
  inviteStaff: (shopId: string) => Promise<void>;
  revokeStaff: (shopId: string, staffId: string) => Promise<void>;
}

export const useStaffManagementStore = create<StaffManagementState>((set, get) => ({
  staff: [],
  listStatus: 'idle',
  listErrorMessage: null,
  formVisible: false,
  form: initialForm,
  formStatus: 'idle',
  formErrorMessage: null,
  actionPendingId: null,

  fetchStaff: async (shopId) => {
    set({ listStatus: 'loading', listErrorMessage: null });

    try {
      const { data, error } = await supabase
        .from('staff')
        .select('id,shop_id,name,phone,status,invite_code,invited_at,accepted_at')
        .eq('shop_id', shopId)
        .order('invited_at', { ascending: true });

      if (error) throw error;

      set({ listStatus: 'idle', staff: data ?? [], listErrorMessage: null });
    } catch (err) {
      const message = err instanceof Error ? err.message : '직원 목록을 불러오지 못했습니다.';
      set({ listStatus: 'error', listErrorMessage: message });
    }
  },

  toggleForm: () =>
    set((state) => ({
      formVisible: !state.formVisible,
      formStatus: 'idle',
      formErrorMessage: null,
      form: state.formVisible ? state.form : initialForm,
    })),

  setFormField: (field, value) =>
    set((state) => ({ form: { ...state.form, [field]: value } })),

  inviteStaff: async (shopId) => {
    const { form } = get();

    if (!form.name.trim()) {
      set({ formStatus: 'error', formErrorMessage: '직원 이름을 입력해주세요.' });
      return;
    }

    set({ formStatus: 'submitting', formErrorMessage: null });

    try {
      const { error } = await supabase.from('staff').insert({
        shop_id: shopId,
        name: form.name.trim(),
        phone: form.phone.trim() || null,
      });

      if (error) throw error;

      set({ formStatus: 'idle', formErrorMessage: null, formVisible: false, form: initialForm });
      await get().fetchStaff(shopId);
    } catch (err) {
      const message = err instanceof Error ? err.message : '직원 초대 중 오류가 발생했습니다.';
      set({ formStatus: 'error', formErrorMessage: message });
    }
  },

  revokeStaff: async (shopId, staffId) => {
    set({ actionPendingId: staffId });

    try {
      const { error } = await supabase.from('staff').update({ status: 'revoked' }).eq('id', staffId);
      if (error) throw error;
      await get().fetchStaff(shopId);
    } catch (err) {
      const message = err instanceof Error ? err.message : '직원 상태 변경 중 오류가 발생했습니다.';
      set({ listStatus: 'error', listErrorMessage: message });
    } finally {
      set({ actionPendingId: null });
    }
  },
}));
