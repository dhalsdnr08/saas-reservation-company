import { create } from 'zustand';
import { combineDateAndTime, shiftDateKey, todayDateKey } from '../lib/date';
import { supabase } from '../lib/supabase';
import { ReservationSlot } from '../types/reservation';
import { PublicService } from '../types/service';
import { ShopPublicProfile } from '../types/shop';

type ShopProfileStatus = 'idle' | 'loading' | 'ready' | 'error';
type ServicesStatus = 'idle' | 'loading' | 'ready' | 'error';
type SlotsStatus = 'idle' | 'loading' | 'ready' | 'error';
type SubmitStatus = 'idle' | 'submitting' | 'success' | 'error';

// step 4(결제)는 선택한 서비스 가격이 0원보다 클 때만 거치고, 무료 서비스는 3에서 바로 5(완료)로 간다.
export type CustomerReservationStep = 1 | 2 | 3 | 4 | 5;

const EXCLUSION_VIOLATION_CODE = '23P01';

interface CustomerReservationRequestState {
  step: CustomerReservationStep;

  shopProfileStatus: ShopProfileStatus;
  shopProfile: ShopPublicProfile | null;
  shopProfileError: string | null;

  serviceOptions: PublicService[];
  servicesStatus: ServicesStatus;
  servicesError: string | null;
  selectedServiceId: string | null;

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

  // 예약 insert 성공 후 채워짐. 결제가 필요한 경우(paymentRequired) usePaymentStore가 이 id로 결제를 시작한다.
  reservationId: string | null;
  paymentRequired: boolean;

  loadShopProfile: (shopId: string) => Promise<void>;
  fetchServiceOptions: (shopId: string) => Promise<void>;
  selectService: (serviceId: string) => void;
  goToStep2: () => void;
  selectDate: (shopId: string, dateKey: string) => void;
  fetchSlots: (shopId: string) => Promise<void>;
  selectTime: (time: string) => void;
  goToStep3: () => void;
  goBackToStep: (step: CustomerReservationStep) => void;
  setCustomerField: (field: 'customerName' | 'customerPhone' | 'memo', value: string) => void;
  setAgreedToPrivacy: (value: boolean) => void;
  submitRequest: (shopId: string) => Promise<void>;
  goToPaymentSuccessStep: () => void;
  reset: () => void;
}

const initialState = {
  step: 1 as CustomerReservationStep,

  shopProfileStatus: 'idle' as ShopProfileStatus,
  shopProfile: null as ShopPublicProfile | null,
  shopProfileError: null as string | null,

  serviceOptions: [] as PublicService[],
  servicesStatus: 'idle' as ServicesStatus,
  servicesError: null as string | null,
  selectedServiceId: null as string | null,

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

  reservationId: null as string | null,
  paymentRequired: false,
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

    fetchServiceOptions: async (shopId) => {
      set({ servicesStatus: 'loading', servicesError: null });

      try {
        const { data, error } = await supabase
          .from('public_shop_services')
          .select('id,shop_id,name,price,duration_minutes')
          .eq('shop_id', shopId);

        if (error) throw error;

        set({ servicesStatus: 'ready', serviceOptions: data ?? [], servicesError: null });
      } catch (err) {
        const message = err instanceof Error ? err.message : '서비스 목록을 불러오지 못했습니다.';
        set({ servicesStatus: 'error', servicesError: message });
      }
    },

    selectService: (serviceId) => set({ selectedServiceId: serviceId, selectedTime: null }),

    goToStep2: () => {
      const { selectedServiceId } = get();
      if (!selectedServiceId) return;
      set({ step: 2 });
    },

    selectDate: (shopId, dateKey) => {
      set({ selectedDate: dateKey, selectedTime: null });
      get().fetchSlots(shopId);
    },

    fetchSlots: async (shopId) => {
      set({ slotsStatus: 'loading', slotsError: null });

      // 날짜 버튼을 빠르게 연달아 탭하면 여러 요청이 동시에 떠 있을 수 있다. 응답이 늦게 온 요청이
      // 이미 다른 날짜를 선택한 최신 상태를 덮어쓰지 않도록, 이 요청이 요청했던 날짜를 고정해두고
      // 최신성 검사 후에만 반영한다(useMonthlyCalendarStore.goToMonth와 동일한 원칙).
      const requestedDate = get().selectedDate;

      try {
        const rangeStart = combineDateAndTime(requestedDate, '00:00').toISOString();
        const rangeEnd = combineDateAndTime(shiftDateKey(requestedDate, 1), '00:00').toISOString();

        const { data, error } = await supabase
          .from('public_reservation_slots')
          .select('shop_id,start_at,end_at,status')
          .eq('shop_id', shopId)
          .gte('start_at', rangeStart)
          .lt('start_at', rangeEnd);

        if (error) throw error;

        if (get().selectedDate !== requestedDate) return;

        set({ slotsStatus: 'ready', slots: data ?? [], slotsError: null });
      } catch (err) {
        if (get().selectedDate !== requestedDate) return;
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
        selectedServiceId,
        serviceOptions,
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
      const service = serviceOptions.find((item) => item.id === selectedServiceId);
      if (!service) {
        set({ submitStatus: 'error', submitErrorMessage: '서비스를 선택해주세요.' });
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
        const endAt = new Date(startAt.getTime() + service.duration_minutes * 60 * 1000);
        const consentedAt = new Date().toISOString();

        const { data: inserted, error } = await supabase
          .from('reservations')
          .insert({
            shop_id: shopId,
            customer_name: customerName.trim(),
            customer_phone: customerPhone.trim(),
            service_id: service.id,
            service_name: service.name,
            start_at: startAt.toISOString(),
            end_at: endAt.toISOString(),
            status: 'pending',
            memo: memo.trim() || null,
            customer_consent_source: 'self_service',
            customer_consented_at: consentedAt,
          })
          .select('id')
          .single();

        if (error) throw error;

        // 가격이 0원인 서비스(예: 무료 상담)는 결제 단계를 건너뛰고 바로 완료 화면으로 간다.
        const requiresPayment = service.price > 0;

        set({
          submitStatus: 'success',
          submitErrorMessage: null,
          reservationId: inserted.id,
          paymentRequired: requiresPayment,
          step: requiresPayment ? 4 : 5,
        });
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
        serviceOptions: get().serviceOptions,
        servicesStatus: get().servicesStatus,
      }),

    goToPaymentSuccessStep: () => set({ step: 5 }),
  })
);
