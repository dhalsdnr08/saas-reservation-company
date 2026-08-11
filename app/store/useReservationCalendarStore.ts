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
  // 상태(status) 구분 없는 전체 직원 이름 맵. 직원별 컬럼 캘린더의 "미배정" 컬럼이 해제(revoked)된
  // 직원이 과거 담당했던 예약의 원래 담당자 이름을 계속 보여줘야 해서 필요하다(staffOptions는
  // status='active'만 담아 이 용도로는 부족함) — outbox/design-staff-column-calendar-2026-08-06.md 1절.
  allStaffNameById: Record<string, string>;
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
  // 직원별 컬럼 캘린더의 빈 슬롯을 탭했을 때 담당 직원·시작 시각을 미리 채운 채로 폼을 연다
  // (설계 문서 2절 "빈 슬롯 탭" 인터랙션).
  openFormPrefilled: (staffId: string | null, time: string) => void;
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
  allStaffNameById: {},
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

    // 이 함수를 호출한 시점의 selectedDate를 고정해둔다. "이전날/다음날" 버튼을 빠르게 연타하면
    // 여러 요청이 동시에 떠 있을 수 있는데, 응답이 늦게 온 요청이 이미 다른 날짜로 이동한 최신
    // 상태를 덮어쓰지 않도록 아래에서 최신성 검사를 한다(useMonthlyCalendarStore.goToMonth와 동일한 원칙).
    const requestedDate = get().selectedDate;

    try {
      const rangeStart = combineDateAndTime(requestedDate, '00:00').toISOString();
      const rangeEnd = combineDateAndTime(shiftDateKey(requestedDate, 1), '00:00').toISOString();

      const { data, error } = await supabase
        .from('reservations')
        .select('*')
        .eq('shop_id', shopId)
        .gte('start_at', rangeStart)
        .lt('start_at', rangeEnd)
        .order('start_at', { ascending: true });

      if (error) throw error;

      if (get().selectedDate !== requestedDate) return;

      set({ listStatus: 'idle', reservations: data ?? [], listErrorMessage: null });
    } catch (err) {
      if (get().selectedDate !== requestedDate) return;
      const message = err instanceof Error ? err.message : '예약 목록을 불러오지 못했습니다.';
      set({ listStatus: 'error', listErrorMessage: message });
    }
  },

  // 팀 전체 직원 목록 (담당자 배정 선택지 + 예약 카드에 담당자 이름 표시용).
  // 오너는 전체, 직원은 같은 샵의 활성 동료까지 RLS로 조회 가능하다(0005 staff_select_team_members
  // 정책은 status로 대상 행을 거르지 않으므로 상태 필터 없이 조회해도 invited/revoked까지 함께
  // 내려온다 — 이걸 이용해 status 필터를 서버가 아닌 클라이언트에서 걸고, 해제된 직원 이름은
  // allStaffNameById로 따로 보관해 컬럼 캘린더의 "미배정" 컬럼에서 재사용한다).
  fetchStaffOptions: async (shopId) => {
    const { data, error } = await supabase
      .from('staff')
      .select('id,shop_id,name,phone,status,invite_code,invited_at,accepted_at')
      .eq('shop_id', shopId)
      .order('accepted_at', { ascending: true });

    if (!error) {
      const all = data ?? [];
      set({
        staffOptions: all.filter((member) => member.status === 'active'),
        allStaffNameById: Object.fromEntries(all.map((member) => [member.id, member.name])),
      });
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

  openFormPrefilled: (staffId, time) =>
    set({
      formVisible: true,
      formStatus: 'idle',
      formErrorMessage: null,
      form: { ...initialForm, staffId, startTime: time },
    }),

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
