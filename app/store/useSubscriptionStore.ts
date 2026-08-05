import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import { ShopSubscription } from '../types/subscription';

type Status = 'idle' | 'loading' | 'error';

interface SubscriptionState {
  subscription: ShopSubscription | null;
  status: Status;
  errorMessage: string | null;
  fetchSubscription: (shopId: string) => Promise<void>;
}

// 구독 상태는 앱에서 조회만 한다(product-spec.md "웹 대시보드에서 처리, 앱은 구독 상태 조회만" —
// 앱스토어 인앱결제 규정 회피). 실제 결제/상태 변경은 이 앱의 범위 밖이며, shop_subscriptions는
// RLS로 오너 select만 허용되고 갱신은 process_payment_webhook과 동일한 원칙의 서버 전용 RPC
// (process_subscription_webhook, 미래 웹 결제 백엔드용)로만 이뤄진다.
export const useSubscriptionStore = create<SubscriptionState>((set) => ({
  subscription: null,
  status: 'idle',
  errorMessage: null,

  fetchSubscription: async (shopId) => {
    set({ status: 'loading', errorMessage: null });

    try {
      const { data, error } = await supabase
        .from('shop_subscriptions')
        .select('id,shop_id,status,current_period_end')
        .eq('shop_id', shopId)
        .maybeSingle();

      if (error) throw error;

      set({ status: 'idle', subscription: data ?? null, errorMessage: null });
    } catch (err) {
      const message = err instanceof Error ? err.message : '구독 상태를 불러오지 못했습니다.';
      set({ status: 'error', errorMessage: message });
    }
  },
}));
