import { create } from 'zustand';
import { ensureAppSession } from '../lib/session';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { Shop } from '../types/shop';

type LoadStatus = 'idle' | 'loading' | 'ready' | 'error';
export type ShopRole = 'owner' | 'staff';

interface CurrentShopState {
  status: LoadStatus;
  shop: Shop | null;
  role: ShopRole | null;
  staffId: string | null;
  errorMessage: string | null;
  loadCurrentShop: () => Promise<void>;
  setShop: (shop: Shop) => void;
  updateShop: (shop: Shop) => void;
}

export const useCurrentShopStore = create<CurrentShopState>((set) => ({
  status: 'idle',
  shop: null,
  role: null,
  staffId: null,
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

    let currentUserId: string | undefined;
    try {
      const session = await ensureAppSession();
      currentUserId = session?.user.id;
    } catch (err) {
      // 인증 세션 자체를 만들지 못한 경우(네트워크 오류, 익명 로그인 비활성화 등)는 실제 오류이므로 에러 화면을 보여준다.
      const message = err instanceof Error ? err.message : '인증 세션을 생성하지 못했습니다.';
      set({ status: 'error', errorMessage: message });
      return;
    }

    if (!currentUserId) {
      set({ status: 'error', errorMessage: '인증 세션을 생성하지 못했습니다.' });
      return;
    }

    const { data: ownedShop, error: ownedShopError } = await supabase
      .from('shops')
      .select('id,name,category,phone,address,description')
      .eq('owner_user_id', currentUserId)
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle();

    // PGRST116("no rows")는 조회 결과가 없다는 뜻일 뿐 실제 오류가 아니므로 신규 사용자/직원 케이스로 취급한다.
    // 그 외 에러(네트워크 실패, 권한/RLS, 테이블 없음 등)만 실제 에러 화면으로 보여준다.
    if (ownedShopError && ownedShopError.code !== 'PGRST116') {
      set({ status: 'error', errorMessage: ownedShopError.message });
      return;
    }

    if (ownedShop) {
      set({ status: 'ready', shop: ownedShop, role: 'owner', staffId: null, errorMessage: null });
      return;
    }

    // 오너로 등록된 샵이 없으면, 초대를 수락한 활성 직원인지 확인한다.
    const { data: staffRow, error: staffError } = await supabase
      .from('staff')
      .select('id,shop_id')
      .eq('user_id', currentUserId)
      .eq('status', 'active')
      .order('accepted_at', { ascending: true })
      .limit(1)
      .maybeSingle();

    if (staffError && staffError.code !== 'PGRST116') {
      set({ status: 'error', errorMessage: staffError.message });
      return;
    }

    if (!staffRow) {
      // 오너도 직원도 아니면 신규 사용자 온보딩 케이스.
      set({ status: 'ready', shop: null, role: null, staffId: null, errorMessage: null });
      return;
    }

    const { data: staffShop, error: staffShopError } = await supabase
      .from('shops')
      .select('id,name,category,phone,address,description')
      .eq('id', staffRow.shop_id)
      .maybeSingle();

    if (staffShopError) {
      set({ status: 'error', errorMessage: staffShopError.message });
      return;
    }

    set({
      status: 'ready',
      shop: staffShop ?? null,
      role: staffShop ? 'staff' : null,
      staffId: staffShop ? staffRow.id : null,
      errorMessage: null,
    });
  },

  setShop: (shop) => set({ status: 'ready', shop, role: 'owner', staffId: null, errorMessage: null }),

  // setShop과 달리 role/staffId/status는 건드리지 않고 shop 레코드만 갱신한다
  // (ShopInfoScreen에서 기존 세션 그대로 샵 정보만 수정했을 때 사용).
  updateShop: (shop) => set({ shop }),
}));
