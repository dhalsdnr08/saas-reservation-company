import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import { PaymentHistoryEntry } from '../types/payment';

type ListStatus = 'idle' | 'loading' | 'error';
type RefundStatus = 'idle' | 'submitting' | 'error';

interface PaymentHistoryState {
  payments: PaymentHistoryEntry[];
  listStatus: ListStatus;
  listErrorMessage: string | null;

  refundingId: string | null;
  refundStatus: RefundStatus;
  refundErrorMessage: string | null;

  fetchPayments: (shopId: string) => Promise<void>;
  requestRefund: (shopId: string, paymentId: string) => Promise<void>;
}

export const usePaymentHistoryStore = create<PaymentHistoryState>((set, get) => ({
  payments: [],
  listStatus: 'idle',
  listErrorMessage: null,

  refundingId: null,
  refundStatus: 'idle',
  refundErrorMessage: null,

  // payments 테이블은 RLS로 오너 select만 허용되고(is_shop_owner), 직원 role은 이 쿼리 자체가 빈 결과를
  // 반환한다(정책이 매칭되지 않음) — 화면 진입은 App.tsx에서 role==='owner'로 이미 막지만, 데이터
  // 계층에서도 이중으로 차단된다.
  fetchPayments: async (shopId) => {
    set({ listStatus: 'loading', listErrorMessage: null });

    try {
      const { data, error } = await supabase
        .from('payments')
        .select(
          'id,shop_id,reservation_id,amount,currency,status,failed_reason,paid_at,refund_requested_at,refunded_at,created_at,reservations(customer_name,service_name,start_at)'
        )
        .eq('shop_id', shopId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      set({ listStatus: 'idle', payments: (data ?? []) as unknown as PaymentHistoryEntry[], listErrorMessage: null });
    } catch (err) {
      const message = err instanceof Error ? err.message : '결제 내역을 불러오지 못했습니다.';
      set({ listStatus: 'error', listErrorMessage: message });
    }
  },

  // 실제 PG 환불 승인/거절은 process_payment_webhook('refunded')로만 확정된다(서버 웹훅 전용, 이
  // 샌드박스에는 실제 PG 연동이 없어 요청만 기록되고 최종 확정은 대기 상태로 남는다 — 알려진 한계,
  // supabase/README.md 0011 절 참고).
  requestRefund: async (shopId, paymentId) => {
    set({ refundingId: paymentId, refundStatus: 'submitting', refundErrorMessage: null });

    try {
      const { error } = await supabase.rpc('request_refund', { p_payment_id: paymentId }).single();
      if (error) throw error;

      set({ refundingId: null, refundStatus: 'idle', refundErrorMessage: null });
      await get().fetchPayments(shopId);
    } catch (err) {
      const message = err instanceof Error ? err.message : '환불 요청 중 오류가 발생했습니다.';
      set({ refundStatus: 'error', refundErrorMessage: message });
    }
  },
}));
