import { create } from 'zustand';
import { formatNotificationMessage } from '../lib/notificationMessage';
import { supabase } from '../lib/supabase';
import { ClaimedNotificationRow, NotificationInboxItem } from '../types/notification';

const POLL_INTERVAL_MS = 15000;
const MAX_ITEMS = 50;

// setInterval 핸들은 리렌더를 유발할 필요가 없는 순수 실행 상태라 모듈 스코프에 둔다.
let pollTimer: ReturnType<typeof setInterval> | null = null;
let activeShopId: string | null = null;

interface NotificationInboxState {
  items: NotificationInboxItem[];
  unreadCount: number;
  pollErrorMessage: string | null;
  startPolling: (shopId: string) => void;
  stopPolling: () => void;
  pollOnce: (shopId: string) => Promise<void>;
  markAllRead: () => void;
}

export const useNotificationInboxStore = create<NotificationInboxState>((set, get) => ({
  items: [],
  unreadCount: 0,
  pollErrorMessage: null,

  startPolling: (shopId) => {
    if (activeShopId === shopId && pollTimer) return;

    get().stopPolling();
    activeShopId = shopId;
    get().pollOnce(shopId);
    pollTimer = setInterval(() => get().pollOnce(shopId), POLL_INTERVAL_MS);
  },

  stopPolling: () => {
    if (pollTimer) clearInterval(pollTimer);
    pollTimer = null;
    activeShopId = null;
  },

  // 큐를 클레임(claim_notification_batch) -> 각 건을 실제로 "발송"(현재 채널: 인앱 알림함에 표시) 시도 ->
  // 성공/실패를 complete_notification으로 기록. 클라이언트는 notification_queue를 직접 insert/update하지 않는다.
  pollOnce: async (shopId) => {
    const { data: claimed, error: claimError } = await supabase.rpc('claim_notification_batch', {
      p_shop_id: shopId,
      p_limit: 20,
    });

    if (claimError) {
      set({ pollErrorMessage: claimError.message });
      return;
    }

    const rows = (claimed ?? []) as ClaimedNotificationRow[];
    if (rows.length === 0) return;

    const delivered: NotificationInboxItem[] = [];

    for (const row of rows) {
      try {
        const message = formatNotificationMessage(row.event_type, row.payload ?? {});
        const { error: completeError } = await supabase.rpc('complete_notification', {
          p_id: row.id,
          p_success: true,
        });
        if (completeError) throw completeError;

        delivered.push({
          id: row.id,
          eventType: row.event_type,
          message,
          createdAt: row.created_at,
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : '알림 처리 중 오류가 발생했습니다.';
        await supabase.rpc('complete_notification', {
          p_id: row.id,
          p_success: false,
          p_error: message,
        });
      }
    }

    if (delivered.length === 0) return;

    set((state) => ({
      items: [...delivered, ...state.items].slice(0, MAX_ITEMS),
      unreadCount: state.unreadCount + delivered.length,
      pollErrorMessage: null,
    }));
  },

  markAllRead: () => set({ unreadCount: 0 }),
}));
