import { create } from 'zustand';
import { combineDateAndTime, isValidTime, shiftDateKey, todayDateKey } from '../lib/date';
import { supabase } from '../lib/supabase';
import { DURATION_OPTIONS, Reservation, ReservationFormInput, ReservationStatus } from '../types/reservation';

type ListStatus = 'idle' | 'loading' | 'error';
type FormStatus = 'idle' | 'submitting' | 'error';

const initialForm: ReservationFormInput = {
  customerName: '',
  customerPhone: '',
  serviceName: '',
  startTime: '10:00',
  durationMinutes: DURATION_OPTIONS[0].minutes,
  memo: '',
};

interface ReservationCalendarState {
  selectedDate: string;
  reservations: Reservation[];
  listStatus: ListStatus;
  listErrorMessage: string | null;
  formVisible: boolean;
  form: ReservationFormInput;
  formStatus: FormStatus;
  formErrorMessage: string | null;
  actionPendingId: string | null;

  setSelectedDate: (dateKey: string) => void;
  shiftSelectedDate: (days: number) => void;
  fetchReservations: (shopId: string) => Promise<void>;
  toggleForm: () => void;
  setFormField: <K extends keyof ReservationFormInput>(field: K, value: ReservationFormInput[K]) => void;
  submitReservation: (shopId: string) => Promise<void>;
  updateStatus: (shopId: string, reservationId: string, status: ReservationStatus) => Promise<void>;
}

export const useReservationCalendarStore = create<ReservationCalendarState>((set, get) => ({
  selectedDate: todayDateKey(),
  reservations: [],
  listStatus: 'idle',
  listErrorMessage: null,
  formVisible: false,
  form: initialForm,
  formStatus: 'idle',
  formErrorMessage: null,
  actionPendingId: null,

  setSelectedDate: (dateKey) => set({ selectedDate: dateKey }),

  shiftSelectedDate: (days) =>
    set((state) => ({ selectedDate: shiftDateKey(state.selectedDate, days) })),

  fetchReservations: async (shopId) => {
    set({ listStatus: 'loading', listErrorMessage: null });

    try {
      const { selectedDate } = get();
      const rangeStart = combineDateAndTime(selectedDate, '00:00').toISOString();
      const rangeEnd = combineDateAndTime(shiftDateKey(selectedDate, 1), '00:00').toISOString();

      const { data, error } = await supabase
        .from('reservations')
        .select('*')
        .eq('shop_id', shopId)
        .gte('start_at', rangeStart)
        .lt('start_at', rangeEnd)
        .order('start_at', { ascending: true });

      if (error) throw error;

      set({ listStatus: 'idle', reservations: data ?? [], listErrorMessage: null });
    } catch (err) {
      const message = err instanceof Error ? err.message : '예약 목록을 불러오지 못했습니다.';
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

  submitReservation: async (shopId) => {
    const { form, selectedDate } = get();

    if (!form.customerName.trim()) {
      set({ formStatus: 'error', formErrorMessage: '고객명을 입력해주세요.' });
      return;
    }
    if (!form.serviceName.trim()) {
      set({ formStatus: 'error', formErrorMessage: '서비스명을 입력해주세요.' });
      return;
    }
    if (!isValidTime(form.startTime)) {
      set({ formStatus: 'error', formErrorMessage: '시작 시각을 HH:mm 형식으로 입력해주세요. (예: 14:00)' });
      return;
    }

    set({ formStatus: 'submitting', formErrorMessage: null });

    try {
      const startAt = combineDateAndTime(selectedDate, form.startTime);
      const endAt = new Date(startAt.getTime() + form.durationMinutes * 60 * 1000);

      const { error } = await supabase.from('reservations').insert({
        shop_id: shopId,
        customer_name: form.customerName.trim(),
        customer_phone: form.customerPhone.trim() || null,
        service_name: form.serviceName.trim(),
        start_at: startAt.toISOString(),
        end_at: endAt.toISOString(),
        memo: form.memo.trim() || null,
      });

      if (error) throw error;

      set({ formStatus: 'idle', formErrorMessage: null, formVisible: false, form: initialForm });
      await get().fetchReservations(shopId);
    } catch (err) {
      const message = err instanceof Error ? err.message : '예약 등록 중 오류가 발생했습니다.';
      set({ formStatus: 'error', formErrorMessage: message });
    }
  },

  updateStatus: async (shopId, reservationId, status) => {
    set({ actionPendingId: reservationId });

    try {
      const { error } = await supabase.from('reservations').update({ status }).eq('id', reservationId);
      if (error) throw error;
      await get().fetchReservations(shopId);
    } catch (err) {
      const message = err instanceof Error ? err.message : '예약 상태 변경 중 오류가 발생했습니다.';
      set({ listStatus: 'error', listErrorMessage: message });
    } finally {
      set({ actionPendingId: null });
    }
  },
}));
