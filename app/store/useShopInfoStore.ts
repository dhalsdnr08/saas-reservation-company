import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import { Shop } from '../types/shop';

type SaveStatus = 'idle' | 'submitting' | 'error';

export interface ShopInfoForm {
  name: string;
  phone: string;
  address: string;
  description: string;
}

interface ShopInfoState {
  editing: boolean;
  form: ShopInfoForm;
  status: SaveStatus;
  errorMessage: string | null;

  startEditing: (shop: Shop) => void;
  cancelEditing: () => void;
  setField: <K extends keyof ShopInfoForm>(field: K, value: ShopInfoForm[K]) => void;
  save: (shopId: string, onSaved: (fields: ShopInfoForm) => void) => Promise<void>;
}

function formFromShop(shop: Shop): ShopInfoForm {
  return {
    name: shop.name,
    phone: shop.phone ?? '',
    address: shop.address ?? '',
    description: shop.description ?? '',
  };
}

export const useShopInfoStore = create<ShopInfoState>((set, get) => ({
  editing: false,
  form: { name: '', phone: '', address: '', description: '' },
  status: 'idle',
  errorMessage: null,

  startEditing: (shop) => set({ editing: true, form: formFromShop(shop), status: 'idle', errorMessage: null }),
  cancelEditing: () => set({ editing: false, status: 'idle', errorMessage: null }),
  setField: (field, value) => set((state) => ({ form: { ...state.form, [field]: value } })),

  save: async (shopId, onSaved) => {
    const { form } = get();

    if (!form.name.trim()) {
      set({ status: 'error', errorMessage: '샵 이름을 입력해주세요.' });
      return;
    }

    set({ status: 'submitting', errorMessage: null });

    try {
      const fields: ShopInfoForm = {
        name: form.name.trim(),
        phone: form.phone.trim(),
        address: form.address.trim(),
        description: form.description.trim(),
      };

      const { error } = await supabase
        .from('shops')
        .update({
          name: fields.name,
          phone: fields.phone || null,
          address: fields.address || null,
          description: fields.description || null,
        })
        .eq('id', shopId);

      if (error) throw error;

      set({ status: 'idle', errorMessage: null, editing: false });
      onSaved(fields);
    } catch (err) {
      const message = err instanceof Error ? err.message : '샵 정보 저장 중 오류가 발생했습니다.';
      set({ status: 'error', errorMessage: message });
    }
  },
}));
