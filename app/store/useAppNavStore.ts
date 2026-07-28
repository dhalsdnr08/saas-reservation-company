import { create } from 'zustand';
import { fetchOwnerLatestShopId } from '../lib/currentShop';

type Screen = 'onboarding' | 'calendar';

interface AppNavState {
  screen: Screen;
  activeShopId: string | null;
  isResolving: boolean;
  resolveInitialScreen: () => Promise<void>;
  goToCalendar: (shopId: string) => void;
  goToOnboarding: () => void;
}

export const useAppNavStore = create<AppNavState>((set) => ({
  screen: 'onboarding',
  activeShopId: null,
  isResolving: true,

  resolveInitialScreen: async () => {
    try {
      const shopId = await fetchOwnerLatestShopId();
      if (shopId) {
        set({ screen: 'calendar', activeShopId: shopId, isResolving: false });
      } else {
        set({ screen: 'onboarding', isResolving: false });
      }
    } catch {
      // Supabase 연결/네트워크 문제 시에도 앱은 계속 쓸 수 있어야 하므로 온보딩으로 폴백한다.
      set({ screen: 'onboarding', isResolving: false });
    }
  },

  goToCalendar: (shopId) => set({ screen: 'calendar', activeShopId: shopId }),
  goToOnboarding: () => set({ screen: 'onboarding', activeShopId: null }),
}));
