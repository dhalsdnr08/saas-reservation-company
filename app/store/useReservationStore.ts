import { create } from 'zustand';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { Reservation, ReservationInput, ReservationStatus } from '../types/reservation';

type FetchStatus = 'idle' | 'loading' | 'error';
type ActionStatus = 'idle' | 'submitting';

interface ReservationState {
  reservations: Reservation[];
  status: FetchStatus;
  errorMessage: string | null;
  actionStatus: ActionStatus;
  actionError: string | null;
  fetchForShop: (shopId: string) => Promise<void>;
  addReservation: (shopId: string, input: ReservationInput) => Promise<boolean>;
  updateStatus: (reservationId: string, status: ReservationStatus) => Promise<void>;
}

export const useReservationStore = create<ReservationState>((set, get) => ({
  reservations: [],
  status: 'idle',
  errorMessage: null,
  actionStatus: 'idle',
  actionError: null,

  fetchForShop: async (shopId) => {
    if (!isSupabaseConfigured) {
      set({ status: 'error', errorMessage: 'Supabase 연결 정보가 설정되지 않았습니다.' });
      return;
    }

    set({ status: 'loading', errorMessage: null });

    const { data, error } = await supabase
      .from('reservations')
      .select('*')
      .eq('shop_id', shopId)
      .order('start_at', { ascending: true });

    if (error) {
      set({ status: 'error', errorMessage: error.message });
      return;
    }

    set({ status: 'idle', reservations: (data ?? []) as Reservation[], errorMessage: null });
  },

  addReservation: async (shopId, input) => {
    if (!isSupabaseConfigured) {
      set({ actionError: 'Supabase 연결 정보가 설정되지 않았습니다.' });
      return false;
    }

    const startAt = new Date(`${input.date}T${input.time}:00`);
    if (Number.isNaN(startAt.getTime())) {
      set({ actionError: '날짜/시간이 올바르지 않습니다.' });
      return false;
    }
    const endAt = new Date(startAt.getTime() + input.durationMinutes * 60000);

    set({ actionStatus: 'submitting', actionError: null });

    const { data, error } = await supabase
      .from('reservations')
      .insert({
        shop_id: shopId,
        customer_name: input.customer_name,
        customer_phone: input.customer_phone || null,
        start_at: startAt.toISOString(),
        end_at: endAt.toISOString(),
        memo: input.memo || null,
      })
      .select('*')
      .single();

    if (error) {
      set({ actionStatus: 'idle', actionError: error.message });
      return false;
    }

    set((state) => ({
      actionStatus: 'idle',
      actionError: null,
      reservations: [...state.reservations, data as Reservation].sort((a, b) =>
        a.start_at.localeCompare(b.start_at)
      ),
    }));
    return true;
  },

  updateStatus: async (reservationId, status) => {
    const prevReservations = get().reservations;
    set({
      reservations: prevReservations.map((r) => (r.id === reservationId ? { ...r, status } : r)),
    });

    const { error } = await supabase.from('reservations').update({ status }).eq('id', reservationId);

    if (error) {
      set({ reservations: prevReservations, errorMessage: error.message });
    }
  },
}));
