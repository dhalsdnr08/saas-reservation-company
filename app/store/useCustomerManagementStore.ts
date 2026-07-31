import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import { CustomerSummary, CustomerVisit, RETURNING_VISIT_THRESHOLD } from '../types/customer';

type ListStatus = 'idle' | 'loading' | 'error';

interface RawReservationRow {
  id: string;
  customer_name: string;
  customer_phone: string | null;
  service_name: string;
  start_at: string;
  status: 'pending' | 'confirmed' | 'cancelled';
}

function buildCustomerSummaries(rows: RawReservationRow[]): CustomerSummary[] {
  const byKey = new Map<string, CustomerSummary>();

  for (const row of rows) {
    const key = row.customer_phone ? `phone:${row.customer_phone}` : `name:${row.customer_name}`;
    const visit: CustomerVisit = {
      reservationId: row.id,
      serviceName: row.service_name,
      startAt: row.start_at,
      status: row.status,
    };

    const existing = byKey.get(key);
    if (!existing) {
      byKey.set(key, {
        key,
        name: row.customer_name,
        phone: row.customer_phone,
        visitCount: 1,
        completedVisitCount: row.status === 'cancelled' ? 0 : 1,
        lastVisitAt: row.start_at,
        lastServiceName: row.service_name,
        isReturning: false,
        visits: [visit],
      });
      continue;
    }

    existing.visitCount += 1;
    if (row.status !== 'cancelled') existing.completedVisitCount += 1;
    existing.visits.push(visit);
    // rows는 start_at 내림차순으로 조회하므로 처음 만난 행이 가장 최근 방문이다.
    if (row.start_at > existing.lastVisitAt) {
      existing.lastVisitAt = row.start_at;
      existing.lastServiceName = row.service_name;
    }
  }

  const summaries = Array.from(byKey.values()).map((summary) => ({
    ...summary,
    isReturning: summary.completedVisitCount >= RETURNING_VISIT_THRESHOLD,
  }));

  summaries.sort((a, b) => (a.lastVisitAt < b.lastVisitAt ? 1 : -1));
  return summaries;
}

interface CustomerManagementState {
  customers: CustomerSummary[];
  listStatus: ListStatus;
  listErrorMessage: string | null;
  searchQuery: string;
  selectedKey: string | null;

  fetchCustomers: (shopId: string) => Promise<void>;
  setSearchQuery: (query: string) => void;
  selectCustomer: (key: string | null) => void;
}

export const useCustomerManagementStore = create<CustomerManagementState>((set) => ({
  customers: [],
  listStatus: 'idle',
  listErrorMessage: null,
  searchQuery: '',
  selectedKey: null,

  fetchCustomers: async (shopId) => {
    set({ listStatus: 'loading', listErrorMessage: null });

    try {
      const { data, error } = await supabase
        .from('reservations')
        .select('id,customer_name,customer_phone,service_name,start_at,status')
        .eq('shop_id', shopId)
        .order('start_at', { ascending: false });

      if (error) throw error;

      set({ listStatus: 'idle', customers: buildCustomerSummaries(data ?? []), listErrorMessage: null });
    } catch (err) {
      const message = err instanceof Error ? err.message : '고객 목록을 불러오지 못했습니다.';
      set({ listStatus: 'error', listErrorMessage: message });
    }
  },

  setSearchQuery: (query) => set({ searchQuery: query }),
  selectCustomer: (key) => set({ selectedKey: key }),
}));
