import { create } from 'zustand';
import { ensureSession, supabase } from '../lib/supabase';
import { ShopCategory } from '../types/shop';

type SubmitStatus = 'idle' | 'submitting' | 'success' | 'error';

type ShopOnboardingState = {
  name: string;
  category: ShopCategory | null;
  phone: string;
  address: string;
  description: string;
  status: SubmitStatus;
  errorMessage: string | null;
  submittedShopId: string | null;
  setField: (field: 'name' | 'phone' | 'address' | 'description', value: string) => void;
  setCategory: (category: ShopCategory) => void;
  reset: () => void;
  submit: () => Promise<void>;
};

const initialState = {
  name: '',
  category: null as ShopCategory | null,
  phone: '',
  address: '',
  description: '',
  status: 'idle' as SubmitStatus,
  errorMessage: null as string | null,
  submittedShopId: null as string | null,
};

export function validateShopForm(state: Pick<ShopOnboardingState, 'name' | 'category'>) {
  if (!state.name.trim()) {
    return '샵 이름을 입력해주세요.';
  }
  if (!state.category) {
    return '업종을 선택해주세요.';
  }
  return null;
}

export const useShopOnboardingStore = create<ShopOnboardingState>((set, get) => ({
  ...initialState,
  setField: (field, value) => set({ [field]: value } as Partial<ShopOnboardingState>),
  setCategory: (category) => set({ category }),
  reset: () => set({ ...initialState }),
  submit: async () => {
    const state = get();
    const validationError = validateShopForm(state);
    if (validationError) {
      set({ status: 'error', errorMessage: validationError });
      return;
    }

    set({ status: 'submitting', errorMessage: null });

    try {
      const session = await ensureSession();
      if (!session) {
        throw new Error('로그인 세션을 생성하지 못했습니다.');
      }

      const { data, error } = await supabase
        .from('shops')
        .insert({
          owner_id: session.user.id,
          name: state.name.trim(),
          category: state.category,
          phone: state.phone.trim() || null,
          address: state.address.trim() || null,
          description: state.description.trim() || null,
        })
        .select('id')
        .single();

      if (error) {
        throw error;
      }

      set({ status: 'success', submittedShopId: data.id, errorMessage: null });
    } catch (err) {
      const message = err instanceof Error ? err.message : '알 수 없는 오류가 발생했습니다.';
      set({ status: 'error', errorMessage: message });
    }
  },
}));
