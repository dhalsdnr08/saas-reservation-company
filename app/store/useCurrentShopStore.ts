import { create } from 'zustand';
import { ensureShopOwnerSession } from '../lib/shopOwnerSession';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { Shop } from '../types/shop';

type LoadStatus = 'idle' | 'loading' | 'ready' | 'error';

interface CurrentShopState {
  status: LoadStatus;
  shop: Shop | null;
  errorMessage: string | null;
  loadCurrentShop: () => Promise<void>;
  setShop: (shop: Shop) => void;
}

export const useCurrentShopStore = create<CurrentShopState>((set) => ({
  status: 'idle',
  shop: null,
  errorMessage: null,

  loadCurrentShop: async () => {
    set({ status: 'loading', errorMessage: null });

    if (!isSupabaseConfigured) {
      set({
        status: 'error',
        errorMessage: 'Supabase 연결 정보가 설정되지 않았습니다. .env의 EXPO_PUBLIC_SUPABASE_URL / ANON_KEY를 확인해주세요.',
      });
      return;
    }

    try {
      const session = await ensureShopOwnerSession();
      const ownerUserId = session?.user.id;

      if (!ownerUserId) {
        throw new Error('인증 세션을 생성하지 못했습니다.');
      }

      const { data, error } = await supabase
        .from('shops')
        .select('id,name,category')
        .eq('owner_user_id', ownerUserId)
        .order('created_at', { ascending: true })
        .limit(1)
        .maybeSingle();

      if (error) throw error;

      set({ status: 'ready', shop: data ?? null, errorMessage: null });
    } catch (err) {
      const message = err instanceof Error ? err.message : '샵 정보를 불러오지 못했습니다.';
      set({ status: 'error', errorMessage: message });
    }
  },

  setShop: (shop) => set({ status: 'ready', shop, errorMessage: null }),
}));
