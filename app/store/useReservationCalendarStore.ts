import { create } from 'zustand';
import { combineDateAndTime, isValidTime, shiftDateKey, todayDateKey } from '../lib/date';
import { supabase } from '../lib/supabase';
import { Reservation, ReservationFormInput, ReservationStatus } from '../types/reservation';
import { Service } from '../types/service';
import { Staff } from '../types/staff';

type ListStatus = 'idle' | 'loading' | 'error';
type FormStatus = 'idle' | 'submitting' | 'error';

const EXCLUSION_VIOLATION_CODE = '23P01';

const initialForm: ReservationFormInput = {
  customerName: '',
  customerPhone: '',
  serviceId: null,
  startTime: '10:00',
  memo: '',
  staffId: null,
};

interface ReservationCalendarState {
  selectedDate: string;
  reservations: Reservation[];
  listStatus: ListStatus;
  listErrorMessage: string | null;
  staffOptions: Staff[];
  serviceOptions: Service[];
  formVisible: boolean;
  form: ReservationFormInput;
  formStatus: FormStatus;
  formErrorMessage: string | null;
  actionPendingId: string | null;

  setSelectedDate: (dateKey: string) => void;
  shiftSelectedDate: (days: number) => void;
  fetchReservations: (shopId: string) => Promise<void>;
  fetchStaffOptions: (shopId: string) => Promise<void>;
  fetchServiceOptions: (shopId: string) => Promise<void>;
  toggleForm: () => void;
  openForm: () => void;
  setFormField: <K extends keyof ReservationFormInput>(field: K, value: ReservationFormInput[K]) => void;
  submitReservation: (shopId: string) => Promise<void>;
  updateStatus: (shopId: string, reservationId: string, status: ReservationStatus) => Promise<void>;
}

export const useReservationCalendarStore = create<ReservationCalendarState>((set, get) => ({
  selectedDate: todayDateKey(),
  reservations: [],
  listStatus: 'idle',
  listErrorMessage: null,
  staffOptions: [],
  serviceOptions: [],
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

  // 팀 전체 직원 목록 (담당자 배정 선택지 + 예약 카드에 담당자 이름 표시용).
  // 오너는 전체, 직원은 같은 샵의 활성 동료까지 RLS로 조회 가능하다.
  fetchStaffOptions: async (shopId) => {
    const { data, error } = await supabase
      .from('staff')
      .select('id,shop_id,name,phone,status,invite_code,invited_at,accepted_at')
      .eq('shop_id', shopId)
      .eq('status', 'active')
      .order('accepted_at', { ascending: true });

    if (!error) {
      set({ staffOptions: data ?? [] });
    }
  },

  // 예약 등록 폼의 서비스 선택지(활성 서비스만). 오너/직원 모두 팀 공유로 조회 가능(0007 RLS).
  fetchServiceOptions: async (shopId) => {
    const { data, error } = await supabase
      .from('services')
      .select('id,shop_id,name,price,duration_minutes,active,created_at,updated_at')
      .eq('shop_id', shopId)
      .eq('active', true)
      .order('created_at', { ascending: true });

    if (!error) {
      set({ serviceOptions: data ?? [] });
    }
  },

  toggleForm: () =>
    set((state) => ({
      formVisible: !state.formVisible,
      formStatus: 'idle',
      formErrorMessage: null,
      form: state.formVisible ? state.form : initialForm,
    })),

  // toggleForm과 달리 이미 열려 있어도 항상 "열림+ 초기화"를 보장한다.
  // 홈 대시보드의 "+ 새 예약" 빠른 액션처럼 다른 화면에서 진입할 때, 폼이 이미 열려 있던 상태에서
  // toggleForm을 쓰면 오히려 닫혀버리는 문제를 피하기 위함.
  openForm: () => set({ formVisible: true, formStatus: 'idle', formErrorMessage: null, form: initialForm }),

  setFormField: (field, value) =>
    set((state) => ({ form: { ...state.form, [field]: value } })),

  submitReservation: async (shopId) => {
    const { form, selectedDate, serviceOptions } = get();

    if (!form.customerName.trim()) {
      set({ formStatus: 'error', formErrorMessage: '고객명을 입력해주세요.' });
      return;
    }
    const service = serviceOptions.find((item) => item.id === form.serviceId);
    if (!service) {
      set({ formStatus: 'error', formErrorMessage: '서비스를 선택해주세요.' });
      return;
    }
    if (!isValidTime(form.startTime)) {
      set({ formStatus: 'error', formErrorMessage: '시작 시각을 HH:mm 형식으로 입력해주세요. (예: 14:00)' });
      return;
    }

    set({ formStatus: 'submitting', formErrorMessage: null });

    try {
      const startAt = combineDateAndTime(selectedDate, form.startTime);
      const endAt = new Date(startAt.getTime() + service.duration_minutes * 60 * 1000);

      const { error } = await supabase.from('reservations').insert({
        shop_id: shopId,
        staff_id: form.staffId,
        customer_name: form.customerName.trim(),
        customer_phone: form.customerPhone.trim() || null,
        service_name: service.name,
        start_at: startAt.toISOString(),
        end_at: endAt.toISOString(),
        memo: form.memo.trim() || null,
      });

      if (error) throw error;

      set({ formStatus: 'idle', formErrorMessage: null, formVisible: false, form: initialForm });
      await get().fetchReservations(shopId);
    } catch (err) {
      const code = (err as { code?: string } | null)?.code;

      if (code === EXCLUSION_VIOLATION_CODE) {
        set({
          formStatus: 'error',
          formErrorMessage: form.staffId
            ? '해당 담당자의 같은 시간대에 이미 다른 예약이 있어요. 시간을 다시 확인해주세요.'
            : '같은 시간대에 이미 다른 예약이 있어요. 시간을 다시 확인해주세요.',
        });
        return;
      }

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
