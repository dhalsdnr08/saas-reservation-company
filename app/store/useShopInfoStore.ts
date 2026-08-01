import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import { Shop, ShopCategory } from '../types/shop';

type Status = 'idle' | 'submitting' | 'error';

export interface ShopInfoForm {
  name: string;
  category: ShopCategory;
  phone: string;
  address: string;
  description: string;
}

function toForm(shop: Shop): ShopInfoForm {
  return {
    name: shop.name,
    category: shop.category,
    phone: shop.phone ?? '',
    address: shop.address ?? '',
    description: shop.description ?? '',
  };
}

interface ShopInfoState {
  editing: boolean;
  form: ShopInfoForm;
  status: Status;
  errorMessage: string | null;
  startEditing: (shop: Shop) => void;
  cancelEditing: () => void;
  setField: <K extends keyof ShopInfoForm>(field: K, value: ShopInfoForm[K]) => void;
  submit: (shopId: string) => Promise<Shop | null>;
}

export const useShopInfoStore = create<ShopInfoState>((set, get) => ({
  editing: false,
  form: { name: '', category: 'etc', phone: '', address: '', description: '' },
  status: 'idle',
  errorMessage: null,

  startEditing: (shop) => set({ editing: true, form: toForm(shop), status: 'idle', errorMessage: null }),
  cancelEditing: () => set({ editing: false, status: 'idle', errorMessage: null }),
  setField: (field, value) => set((state) => ({ form: { ...state.form, [field]: value } })),

  submit: async (shopId) => {
    const { form } = get();

    if (!form.name.trim()) {
      set({ status: 'error', errorMessage: '샵 이름을 입력해주세요.' });
      return null;
    }

    set({ status: 'submitting', errorMessage: null });

    try {
      const { data, error } = await supabase
        .from('shops')
        .update({
          name: form.name.trim(),
          category: form.category,
          phone: form.phone.trim() || null,
          address: form.address.trim() || null,
          description: form.description.trim() || null,
        })
        .eq('id', shopId)
        .select('id,name,category,phone,address,description')
        .single();

      if (error) throw error;

      set({ editing: false, status: 'idle', errorMessage: null });
      return data as Shop;
    } catch (err) {
      const message = err instanceof Error ? err.message : '샵 정보 수정 중 오류가 발생했습니다.';
      set({ status: 'error', errorMessage: message });
      return null;
    }
  },
}));
