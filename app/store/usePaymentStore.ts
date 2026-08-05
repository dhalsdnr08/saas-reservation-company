import { create } from 'zustand';
import { supabase } from '../lib/supabase';
import { PaymentIntent, PaymentStatus } from '../types/payment';

const POLL_INTERVAL_MS = 3000;

// 결제 성공/실패가 확정되면(터미널 상태) 더 기다릴 필요가 없으므로 폴링을 멈춘다.
// pending만 계속 기다린다 — refund_requested/refunded는 결제 직후 흐름에서는 나타나지 않지만
// 혹시 나타나도 폴링을 계속할 이유가 없어 함께 종료 상태로 취급한다.
const TERMINAL_STATUSES: PaymentStatus[] = ['paid', 'failed', 'cancelled', 'refund_requested', 'refunded'];

let pollTimer: ReturnType<typeof setInterval> | null = null;

type IntentStatus = 'idle' | 'creating' | 'ready' | 'error';
type PollState = 'idle' | 'polling' | 'error';

interface PaymentState {
  intentStatus: IntentStatus;
  intent: PaymentIntent | null;
  intentErrorMessage: string | null;

  pollState: PollState;
  paymentStatus: PaymentStatus | null;
  failedReason: string | null;
  pollErrorMessage: string | null;

  agreedToConsent: boolean;
  consentStatus: 'idle' | 'recording' | 'error';
  consentErrorMessage: string | null;

  createIntent: (reservationId: string) => Promise<void>;
  startPolling: () => void;
  stopPolling: () => void;
  setAgreedToConsent: (value: boolean) => void;
  recordConsent: () => Promise<boolean>;
  reset: () => void;
}

const initialState = {
  intentStatus: 'idle' as IntentStatus,
  intent: null as PaymentIntent | null,
  intentErrorMessage: null as string | null,

  pollState: 'idle' as PollState,
  paymentStatus: null as PaymentStatus | null,
  failedReason: null as string | null,
  pollErrorMessage: null as string | null,

  agreedToConsent: false,
  consentStatus: 'idle' as 'idle' | 'recording' | 'error',
  consentErrorMessage: null as string | null,
};

export const usePaymentStore = create<PaymentState>((set, get) => ({
  ...initialState,

  // 금액은 서버(create_payment_intent -> services.price)에서 계산된 값만 신뢰한다.
  // 재시도(이전 시도가 실패/취소된 경우)도 동일 RPC를 다시 호출하면 같은 결제 행이 초기화되어 재사용된다.
  createIntent: async (reservationId) => {
    set({ intentStatus: 'creating', intentErrorMessage: null });

    const { data, error } = await supabase
      .rpc('create_payment_intent', { p_reservation_id: reservationId })
      .single();

    if (error) {
      const message = error.message === 'ALREADY_PAID' ? '이미 결제가 완료된 예약이에요.' : error.message;
      set({ intentStatus: 'error', intentErrorMessage: message });
      return;
    }

    set({
      intentStatus: 'ready',
      intent: data as PaymentIntent,
      intentErrorMessage: null,
      paymentStatus: 'pending',
    });
  },

  // 결제 성공/실패는 클라이언트가 스스로 판단하지 않고, 서버(payments 테이블, 웹훅으로만 갱신됨)를
  // 주기적으로 재조회해 반영한다(PRD 3.1.1). PG 결제 화면에서 돌아온 직후에도 이 폴링이 최신 상태로
  // 화면을 복구해준다.
  startPolling: () => {
    const { intent } = get();
    if (!intent || pollTimer) return;

    set({ pollState: 'polling', pollErrorMessage: null });

    const poll = async () => {
      const { data, error } = await supabase
        .rpc('get_payment_status', { p_pg_order_id: intent.pg_order_id })
        .single();

      if (error) {
        set({ pollState: 'error', pollErrorMessage: error.message });
        return;
      }

      const result = data as { status: PaymentStatus; failed_reason: string | null };
      set({ paymentStatus: result.status, failedReason: result.failed_reason, pollErrorMessage: null });

      if (TERMINAL_STATUSES.includes(result.status)) {
        get().stopPolling();
      }
    };

    poll();
    pollTimer = setInterval(poll, POLL_INTERVAL_MS);
  },

  stopPolling: () => {
    if (pollTimer) clearInterval(pollTimer);
    pollTimer = null;
    set({ pollState: 'idle' });
  },

  setAgreedToConsent: (value) => set({ agreedToConsent: value }),

  // consent-templates.md 8절 "결제하기 버튼 활성화 조건" — 체크박스는 버튼을 켜고 끄는 UI 게이트일 뿐이고,
  // 실제 동의 시각은 결제 시도 직전에 이 RPC로 서버(payments.customer_consented_at)에 기록한다.
  // intent 생성(createIntent)은 금액을 보여주기 위해 화면 진입 시 자동 호출되어 동의보다 먼저 일어나므로,
  // 동의 기록을 그 호출에 끼워 넣지 않고 별도 RPC로 분리했다(0012 마이그레이션 참고).
  recordConsent: async () => {
    const { intent, agreedToConsent } = get();
    if (!intent || !agreedToConsent) return false;

    set({ consentStatus: 'recording', consentErrorMessage: null });

    const { error } = await supabase.rpc('record_payment_consent', {
      p_payment_id: intent.payment_id,
      p_consented_at: new Date().toISOString(),
    });

    if (error) {
      set({ consentStatus: 'error', consentErrorMessage: error.message });
      return false;
    }

    set({ consentStatus: 'idle', consentErrorMessage: null });
    return true;
  },

  reset: () => {
    get().stopPolling();
    set({ ...initialState });
  },
}));
