import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import { Service, ServiceFormInput, SERVICE_DURATION_PRESETS } from '../types/service';

type ListStatus = 'idle' | 'loading' | 'error';
type FormStatus = 'idle' | 'submitting' | 'error';

const initialForm: ServiceFormInput = {
  name: '',
  price: '',
  durationMinutes: SERVICE_DURATION_PRESETS[0],
};

interface ServiceCatalogState {
  services: Service[];
  listStatus: ListStatus;
  listErrorMessage: string | null;
  formVisible: boolean;
  form: ServiceFormInput;
  formStatus: FormStatus;
  formErrorMessage: string | null;
  actionPendingId: string | null;

  fetchServices: (shopId: string) => Promise<void>;
  toggleForm: () => void;
  setFormField: <K extends keyof ServiceFormInput>(field: K, value: ServiceFormInput[K]) => void;
  addService: (shopId: string) => Promise<void>;
  setActive: (shopId: string, serviceId: string, active: boolean) => Promise<void>;
}

export const useServiceCatalogStore = create<ServiceCatalogState>((set, get) => ({
  services: [],
  listStatus: 'idle',
  listErrorMessage: null,
  formVisible: false,
  form: initialForm,
  formStatus: 'idle',
  formErrorMessage: null,
  actionPendingId: null,

  fetchServices: async (shopId) => {
    set({ listStatus: 'loading', listErrorMessage: null });

    try {
      const { data, error } = await supabase
        .from('services')
        .select('id,shop_id,name,price,duration_minutes,active,created_at,updated_at')
        .eq('shop_id', shopId)
        .order('created_at', { ascending: true });

      if (error) throw error;

      set({ listStatus: 'idle', services: data ?? [], listErrorMessage: null });
    } catch (err) {
      const message = err instanceof Error ? err.message : '서비스 목록을 불러오지 못했습니다.';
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

  addService: async (shopId) => {
    const { form } = get();

    if (!form.name.trim()) {
      set({ formStatus: 'error', formErrorMessage: '서비스명을 입력해주세요.' });
      return;
    }

    const price = Number(form.price);
    if (form.price.trim() === '' || Number.isNaN(price) || price < 0) {
      set({ formStatus: 'error', formErrorMessage: '가격을 올바른 숫자로 입력해주세요.' });
      return;
    }

    set({ formStatus: 'submitting', formErrorMessage: null });

    try {
      const { error } = await supabase.from('services').insert({
        shop_id: shopId,
        name: form.name.trim(),
        price: Math.round(price),
        duration_minutes: form.durationMinutes,
      });

      if (error) throw error;

      set({ formStatus: 'idle', formErrorMessage: null, formVisible: false, form: initialForm });
      await get().fetchServices(shopId);
    } catch (err) {
      const message = err instanceof Error ? err.message : '서비스 등록 중 오류가 발생했습니다.';
      set({ formStatus: 'error', formErrorMessage: message });
    }
  },

  setActive: async (shopId, serviceId, active) => {
    set({ actionPendingId: serviceId });

    try {
      const { error } = await supabase.from('services').update({ active }).eq('id', serviceId);
      if (error) throw error;
      await get().fetchServices(shopId);
    } catch (err) {
      const message = err instanceof Error ? err.message : '서비스 상태 변경 중 오류가 발생했습니다.';
      set({ listStatus: 'error', listErrorMessage: message });
    } finally {
      set({ actionPendingId: null });
    }
  },
}));
