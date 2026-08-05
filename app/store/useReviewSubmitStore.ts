import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import { ReviewPrompt, ReviewSubmitResult } from '../types/review';

// 08-01 보완 사항: 로딩 / 유효+미작성(form) / 유효+이미작성(읽기전용) / 무효·만료 4갈래 분기.
// 제출 성공 후에는 success로 별도 전환(완료 화면).
type ReviewSubmitStatus = 'loading' | 'form' | 'already_submitted' | 'invalid' | 'submitting' | 'success';

const INVALID_TOKEN_MESSAGE = '유효하지 않은 리뷰 링크예요';

interface ReviewSubmitState {
  status: ReviewSubmitStatus;
  prompt: ReviewPrompt | null;
  result: ReviewSubmitResult | null;
  rating: number;
  comment: string;
  agreedToPrivacy: boolean;
  submitErrorMessage: string | null;

  loadPrompt: (token: string) => Promise<void>;
  setRating: (value: number) => void;
  setComment: (value: string) => void;
  setAgreedToPrivacy: (value: boolean) => void;
  submit: (token: string) => Promise<void>;
}

export const useReviewSubmitStore = create<ReviewSubmitState>((set, get) => ({
  status: 'loading',
  prompt: null,
  result: null,
  rating: 0,
  comment: '',
  agreedToPrivacy: false,
  submitErrorMessage: null,

  loadPrompt: async (token) => {
    set({ status: 'loading' });

    try {
      const { data, error } = await supabase.rpc('get_review_prompt', { p_review_token: token }).maybeSingle();

      if (error || !data) {
        set({ status: 'invalid', prompt: null });
        return;
      }

      const prompt = data as ReviewPrompt;
      if (prompt.submitted_at) {
        set({ status: 'already_submitted', prompt, rating: prompt.rating ?? 0, comment: prompt.comment ?? '' });
        return;
      }

      set({ status: 'form', prompt, rating: 0, comment: '', agreedToPrivacy: false });
    } catch {
      set({ status: 'invalid', prompt: null });
    }
  },

  setRating: (value) => set({ rating: value }),
  setComment: (value) => set({ comment: value }),
  setAgreedToPrivacy: (value) => set({ agreedToPrivacy: value }),

  submit: async (token) => {
    const { rating, comment, agreedToPrivacy } = get();

    if (rating < 1) {
      set({ submitErrorMessage: '별점을 선택해주세요.' });
      return;
    }
    if (!agreedToPrivacy) {
      set({ submitErrorMessage: '리뷰 공개에 동의해주세요.' });
      return;
    }

    set({ status: 'submitting', submitErrorMessage: null });

    try {
      const { data, error } = await supabase
        .rpc('submit_review', {
          p_review_token: token,
          p_rating: rating,
          p_comment: comment.trim() || null,
          p_consented_at: new Date().toISOString(),
        })
        .maybeSingle();

      if (error) {
        if (error.message.includes('REVIEW_TOKEN_NOT_FOUND')) {
          set({ status: 'invalid', submitErrorMessage: null });
          return;
        }
        throw error;
      }

      if (!data) {
        set({ status: 'invalid', submitErrorMessage: null });
        return;
      }

      set({ status: 'success', result: data as ReviewSubmitResult, submitErrorMessage: null });
    } catch (err) {
      const message = err instanceof Error ? err.message : '리뷰 제출 중 오류가 발생했습니다.';
      set({ status: 'form', submitErrorMessage: message });
    }
  },
}));

export { INVALID_TOKEN_MESSAGE };
