import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import { ReviewListItem, ReviewSortOption } from '../types/review';

type ListStatus = 'idle' | 'loading' | 'error';
type ReplyStatus = 'idle' | 'submitting' | 'error';

interface RawReviewRow {
  id: string;
  rating: number;
  comment: string | null;
  submitted_at: string;
  owner_reply: string | null;
  owner_replied_at: string | null;
  reservation_id: string;
}

interface RawReservationRow {
  id: string;
  customer_name: string;
  service_name: string;
  start_at: string;
}

interface ReviewsState {
  reviews: ReviewListItem[];
  listStatus: ListStatus;
  listErrorMessage: string | null;
  sort: ReviewSortOption;

  replyDraftId: string | null;
  replyDraftText: string;
  replyStatus: ReplyStatus;
  replyErrorMessage: string | null;

  fetchReviews: (shopId: string) => Promise<void>;
  setSort: (sort: ReviewSortOption) => void;
  openReplyDraft: (reviewId: string, existingReply: string | null) => void;
  closeReplyDraft: () => void;
  setReplyDraftText: (text: string) => void;
  saveReply: (shopId: string, reviewId: string) => Promise<void>;
  deleteReply: (shopId: string, reviewId: string) => Promise<void>;
}

export const useReviewsStore = create<ReviewsState>((set, get) => ({
  reviews: [],
  listStatus: 'idle',
  listErrorMessage: null,
  sort: 'recent',

  replyDraftId: null,
  replyDraftText: '',
  replyStatus: 'idle',
  replyErrorMessage: null,

  fetchReviews: async (shopId) => {
    set({ listStatus: 'loading', listErrorMessage: null });

    try {
      const { data: reviewRows, error: reviewError } = await supabase
        .from('reviews')
        .select('id,rating,comment,submitted_at,owner_reply,owner_replied_at,reservation_id')
        .eq('shop_id', shopId)
        .not('submitted_at', 'is', null)
        .order('submitted_at', { ascending: false });

      if (reviewError) throw reviewError;

      const rows = (reviewRows ?? []) as RawReviewRow[];
      if (rows.length === 0) {
        set({ listStatus: 'idle', reviews: [], listErrorMessage: null });
        return;
      }

      const reservationIds = rows.map((row) => row.reservation_id);
      const { data: reservationRows, error: reservationError } = await supabase
        .from('reservations')
        .select('id,customer_name,service_name,start_at')
        .in('id', reservationIds);

      if (reservationError) throw reservationError;

      const reservationById = new Map(
        ((reservationRows ?? []) as RawReservationRow[]).map((row) => [row.id, row])
      );

      const merged: ReviewListItem[] = rows.map((row) => {
        const reservation = reservationById.get(row.reservation_id);
        return {
          id: row.id,
          rating: row.rating,
          comment: row.comment,
          submitted_at: row.submitted_at,
          owner_reply: row.owner_reply,
          owner_replied_at: row.owner_replied_at,
          customer_name: reservation?.customer_name ?? '고객',
          service_name: reservation?.service_name ?? '',
          start_at: reservation?.start_at ?? row.submitted_at,
        };
      });

      set({ listStatus: 'idle', reviews: merged, listErrorMessage: null });
    } catch (err) {
      const message = err instanceof Error ? err.message : '리뷰 목록을 불러오지 못했습니다.';
      set({ listStatus: 'error', listErrorMessage: message });
    }
  },

  setSort: (sort) => set({ sort }),

  openReplyDraft: (reviewId, existingReply) =>
    set({ replyDraftId: reviewId, replyDraftText: existingReply ?? '', replyStatus: 'idle', replyErrorMessage: null }),

  closeReplyDraft: () => set({ replyDraftId: null, replyDraftText: '', replyStatus: 'idle', replyErrorMessage: null }),

  setReplyDraftText: (text) => set({ replyDraftText: text }),

  saveReply: async (shopId, reviewId) => {
    const { replyDraftText } = get();
    const trimmed = replyDraftText.trim();

    if (!trimmed) {
      set({ replyStatus: 'error', replyErrorMessage: '답글 내용을 입력해주세요.' });
      return;
    }

    set({ replyStatus: 'submitting', replyErrorMessage: null });

    try {
      const { error } = await supabase
        .from('reviews')
        .update({ owner_reply: trimmed, owner_replied_at: new Date().toISOString() })
        .eq('id', reviewId);

      if (error) throw error;

      set({ replyStatus: 'idle', replyDraftId: null, replyDraftText: '', replyErrorMessage: null });
      await get().fetchReviews(shopId);
    } catch (err) {
      const message = err instanceof Error ? err.message : '답글 저장 중 오류가 발생했습니다.';
      set({ replyStatus: 'error', replyErrorMessage: message });
    }
  },

  deleteReply: async (shopId, reviewId) => {
    set({ replyStatus: 'submitting', replyErrorMessage: null });

    try {
      const { error } = await supabase
        .from('reviews')
        .update({ owner_reply: null, owner_replied_at: null })
        .eq('id', reviewId);

      if (error) throw error;

      set({ replyStatus: 'idle', replyDraftId: null, replyDraftText: '', replyErrorMessage: null });
      await get().fetchReviews(shopId);
    } catch (err) {
      const message = err instanceof Error ? err.message : '답글 삭제 중 오류가 발생했습니다.';
      set({ replyStatus: 'error', replyErrorMessage: message });
    }
  },
}));
