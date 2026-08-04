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
    // 리마인드 스케줄러(1.2.2)를 대신할 별도 서버 크론이 이 샌드박스에는 없어(서비스 롤 키 미보유),
    // 오너/직원 앱이 열려 있는 동안의 이 폴링에 편승해 리마인드 적재를 시도한다. 실패해도 알림 클레임
    // 자체는 계속 진행해야 하므로 조용히 무시한다(알려진 한계: 앱이 닫혀 있으면 리마인드도 적재되지 않음,
    // docs/status/dev.md에 기록).
    await supabase.rpc('enqueue_shop_reminders', { p_shop_id: shopId }).then(
      () => {},
      () => {}
    );

    // 리뷰 토큰 발급(백로그 11번)도 완료된 예약을 "감지"해야 하는 지연 트리거라 동일한 제약을 갖는다
    // (outbox/review-design-reconciliation-2026-08-03.md "미해결" 절 권고대로 리마인드와 같은 폴링에 편승).
    await supabase.rpc('issue_shop_review_tokens', { p_shop_id: shopId }).then(
      () => {},
      () => {}
    );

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
          status: 'sent',
        });
      } catch (err) {
        const message = err instanceof Error ? err.message : '알림 처리 중 오류가 발생했습니다.';
        await supabase.rpc('complete_notification', {
          p_id: row.id,
          p_success: false,
          p_error: message,
        });
        // AC2: 실패도 인앱 알림함에 기록되어야 하므로 성공 건과 함께 표시 목록에 담는다.
        delivered.push({
          id: row.id,
          eventType: row.event_type,
          message: formatNotificationMessage(row.event_type, row.payload ?? {}),
          createdAt: row.created_at,
          status: 'failed',
          errorMessage: message,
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
