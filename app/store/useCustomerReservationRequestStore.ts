import { create } from 'zustand';
import { combineDateAndTime, shiftDateKey, todayDateKey } from '../lib/date';
import { supabase } from '../lib/supabase';
import { DURATION_OPTIONS, ReservationSlot } from '../types/reservation';
import { Shop } from '../types/shop';

type ShopProfileStatus = 'idle' | 'loading' | 'ready' | 'error';
type SlotsStatus = 'idle' | 'loading' | 'ready' | 'error';
type SubmitStatus = 'idle' | 'submitting' | 'success' | 'error';

export type CustomerReservationStep = 1 | 2 | 3 | 4;

const EXCLUSION_VIOLATION_CODE = '23P01';

interface CustomerReservationRequestState {
  step: CustomerReservationStep;

  shopProfileStatus: ShopProfileStatus;
  shopProfile: Shop | null;
  shopProfileError: string | null;

  serviceName: string;
  durationMinutes: number;

  selectedDate: string;
  slots: ReservationSlot[];
  slotsStatus: SlotsStatus;
  slotsError: string | null;
  selectedTime: string | null;

  customerName: string;
  customerPhone: string;
  memo: string;
  agreedToPrivacy: boolean;

  submitStatus: SubmitStatus;
  submitErrorMessage: string | null;

  loadShopProfile: (shopId: string) => Promise<void>;
  setServiceName: (value: string) => void;
  setDurationMinutes: (value: number) => void;
  goToStep2: () => void;
  selectDate: (shopId: string, dateKey: string) => void;
  fetchSlots: (shopId: string) => Promise<void>;
  selectTime: (time: string) => void;
  goToStep3: () => void;
  goBackToStep: (step: CustomerReservationStep) => void;
  setCustomerField: (field: 'customerName' | 'customerPhone' | 'memo', value: string) => void;
  setAgreedToPrivacy: (value: boolean) => void;
  submitRequest: (shopId: string) => Promise<void>;
  reset: () => void;
}

const initialState = {
  step: 1 as CustomerReservationStep,

  shopProfileStatus: 'idle' as ShopProfileStatus,
  shopProfile: null as Shop | null,
  shopProfileError: null as string | null,

  serviceName: '',
  durationMinutes: DURATION_OPTIONS[0].minutes,

  selectedDate: todayDateKey(),
  slots: [] as ReservationSlot[],
  slotsStatus: 'idle' as SlotsStatus,
  slotsError: null as string | null,
  selectedTime: null as string | null,

  customerName: '',
  customerPhone: '',
  memo: '',
  agreedToPrivacy: false,

  submitStatus: 'idle' as SubmitStatus,
  submitErrorMessage: null as string | null,
};

export const useCustomerReservationRequestStore = create<CustomerReservationRequestState>(
  (set, get) => ({
    ...initialState,

    loadShopProfile: async (shopId) => {
      set({ shopProfileStatus: 'loading', shopProfileError: null });

      try {
        const { data, error } = await supabase
          .from('shop_public_profiles')
          .select('id,name,category')
          .eq('id', shopId)
          .maybeSingle();

        if (error) throw error;
        if (!data) {
          set({ shopProfileStatus: 'error', shopProfileError: '샵 정보를 찾을 수 없습니다.' });
          return;
        }

        set({ shopProfileStatus: 'ready', shopProfile: data, shopProfileError: null });
      } catch (err) {
        const message = err instanceof Error ? err.message : '샵 정보를 불러오지 못했습니다.';
        set({ shopProfileStatus: 'error', shopProfileError: message });
      }
    },

    setServiceName: (value) => set({ serviceName: value }),
    setDurationMinutes: (value) => set({ durationMinutes: value, selectedTime: null }),

    goToStep2: () => {
      const { serviceName } = get();
      if (!serviceName.trim()) return;
      set({ step: 2 });
    },

    selectDate: (shopId, dateKey) => {
      set({ selectedDate: dateKey, selectedTime: null });
      get().fetchSlots(shopId);
    },

    fetchSlots: async (shopId) => {
      set({ slotsStatus: 'loading', slotsError: null });

      try {
        const { selectedDate } = get();
        const rangeStart = combineDateAndTime(selectedDate, '00:00').toISOString();
        const rangeEnd = combineDateAndTime(shiftDateKey(selectedDate, 1), '00:00').toISOString();

        const { data, error } = await supabase
          .from('public_reservation_slots')
          .select('shop_id,start_at,end_at,status')
          .eq('shop_id', shopId)
          .gte('start_at', rangeStart)
          .lt('start_at', rangeEnd);

        if (error) throw error;

        set({ slotsStatus: 'ready', slots: data ?? [], slotsError: null });
      } catch (err) {
        const message = err instanceof Error ? err.message : '예약 가능 시간을 불러오지 못했습니다.';
        set({ slotsStatus: 'error', slotsError: message });
      }
    },

    selectTime: (time) => set({ selectedTime: time }),

    goToStep3: () => {
      const { selectedTime } = get();
      if (!selectedTime) return;
      set({ step: 3 });
    },

    goBackToStep: (step) => set({ step }),

    setCustomerField: (field, value) => set({ [field]: value } as Pick<CustomerReservationRequestState, typeof field>),
    setAgreedToPrivacy: (value) => set({ agreedToPrivacy: value }),

    submitRequest: async (shopId) => {
      const {
        customerName,
        customerPhone,
        serviceName,
        durationMinutes,
        selectedDate,
        selectedTime,
        memo,
        agreedToPrivacy,
      } = get();

      if (!customerName.trim()) {
        set({ submitStatus: 'error', submitErrorMessage: '이름을 입력해주세요.' });
        return;
      }
      if (!customerPhone.trim()) {
        set({ submitStatus: 'error', submitErrorMessage: '전화번호를 입력해주세요.' });
        return;
      }
      if (!selectedTime) {
        set({ submitStatus: 'error', submitErrorMessage: '예약 시간을 선택해주세요.' });
        return;
      }
      if (!agreedToPrivacy) {
        set({ submitStatus: 'error', submitErrorMessage: '개인정보 수집·이용에 동의해주세요.' });
        return;
      }

      set({ submitStatus: 'submitting', submitErrorMessage: null });

      try {
        const startAt = combineDateAndTime(selectedDate, selectedTime);
        const endAt = new Date(startAt.getTime() + durationMinutes * 60 * 1000);
        const consentedAt = new Date().toISOString();

        const { error } = await supabase.from('reservations').insert({
          shop_id: shopId,
          customer_name: customerName.trim(),
          customer_phone: customerPhone.trim(),
          service_name: serviceName.trim(),
          start_at: startAt.toISOString(),
          end_at: endAt.toISOString(),
          status: 'pending',
          memo: memo.trim() || null,
          customer_consent_source: 'self_service',
          customer_consented_at: consentedAt,
        });

        if (error) throw error;

        set({ submitStatus: 'success', submitErrorMessage: null, step: 4 });
      } catch (err) {
        const code = (err as { code?: string } | null)?.code;

        if (code === EXCLUSION_VIOLATION_CODE) {
          await get().fetchSlots(shopId);
          set({
            submitStatus: 'error',
            submitErrorMessage: '방금 다른 분이 먼저 예약했어요. 다른 시간을 선택해주세요.',
            selectedTime: null,
            step: 2,
          });
          return;
        }

        const message = err instanceof Error ? err.message : '예약 신청 중 오류가 발생했습니다.';
        set({ submitStatus: 'error', submitErrorMessage: message });
      }
    },

    reset: () =>
      set({
        ...initialState,
        selectedDate: todayDateKey(),
        shopProfileStatus: get().shopProfileStatus,
        shopProfile: get().shopProfile,
      }),
  })
);
