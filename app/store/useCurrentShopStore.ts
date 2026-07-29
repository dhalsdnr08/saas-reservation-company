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

    let ownerUserId: string | undefined;
    try {
      const session = await ensureShopOwnerSession();
      ownerUserId = session?.user.id;
    } catch (err) {
      // 인증 세션 자체를 만들지 못한 경우(네트워크 오류, 익명 로그인 비활성화 등)는 실제 오류이므로 에러 화면을 보여준다.
      const message = err instanceof Error ? err.message : '인증 세션을 생성하지 못했습니다.';
      set({ status: 'error', errorMessage: message });
      return;
    }

    if (!ownerUserId) {
      set({ status: 'error', errorMessage: '인증 세션을 생성하지 못했습니다.' });
      return;
    }

    const { data, error } = await supabase
      .from('shops')
      .select('id,name,category')
      .eq('owner_user_id', ownerUserId)
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle();

    // PGRST116("no rows")는 조회 결과가 없다는 뜻일 뿐 실제 오류가 아니므로 신규 사용자 케이스로 취급한다.
    // 그 외 에러(네트워크 실패, 권한/RLS, 테이블 없음 등)만 실제 에러 화면으로 보여준다.
    if (error && error.code !== 'PGRST116') {
      set({ status: 'error', errorMessage: error.message });
      return;
    }

    set({ status: 'ready', shop: data ?? null, errorMessage: null });
  },

  setShop: (shop) => set({ status: 'ready', shop, errorMessage: null }),
}));
