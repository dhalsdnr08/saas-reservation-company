import { create } from 'zustand';
import { ensureShopOwnerSession } from '../lib/shopOwnerSession';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { ShopOnboardingInput } from '../types/shop';

type SubmitStatus = 'idle' | 'submitting' | 'success' | 'error';

interface ShopOnboardingState {
  form: ShopOnboardingInput;
  status: SubmitStatus;
  errorMessage: string | null;
  createdShopId: string | null;
  setField: <K extends keyof ShopOnboardingInput>(field: K, value: ShopOnboardingInput[K]) => void;
  reset: () => void;
  submit: () => Promise<void>;
}

const initialForm: ShopOnboardingInput = {
  name: '',
  category: 'golf_lesson',
  phone: '',
  address: '',
  description: '',
  agreedToPrivacy: false,
};

export const useShopOnboardingStore = create<ShopOnboardingState>((set, get) => ({
  form: initialForm,
  status: 'idle',
  errorMessage: null,
  createdShopId: null,

  setField: (field, value) =>
    set((state) => ({ form: { ...state.form, [field]: value } })),

  reset: () => set({ form: initialForm, status: 'idle', errorMessage: null, createdShopId: null }),

  submit: async () => {
    const { form } = get();

    if (!form.name.trim()) {
      set({ status: 'error', errorMessage: '샵 이름을 입력해주세요.' });
      return;
    }

    if (!form.agreedToPrivacy) {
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
      const session = await ensureShopOwnerSession();
      const ownerUserId = session?.user.id;

      if (!ownerUserId) {
        throw new Error('인증 세션을 생성하지 못했습니다.');
      }

      const agreedAt = new Date().toISOString();

      const { data, error } = await supabase
        .from('shops')
        .insert({
          owner_user_id: ownerUserId,
          name: form.name.trim(),
          category: form.category,
          phone: form.phone.trim() || null,
          address: form.address.trim() || null,
          description: form.description.trim() || null,
          privacy_agreed_at: agreedAt,
          terms_agreed_at: agreedAt,
        })
        .select('id')
        .single();

      if (error) throw error;

      set({ status: 'success', createdShopId: data.id, errorMessage: null });
    } catch (err) {
      const message = err instanceof Error ? err.message : '샵 등록 중 오류가 발생했습니다.';
      set({ status: 'error', errorMessage: message });
    }
  },
}));
