export type SubscriptionStatus = 'trialing' | 'active' | 'past_due' | 'expired';

export const SUBSCRIPTION_STATUS_LABEL: Record<SubscriptionStatus, string> = {
  trialing: '체험 기간',
  active: '활성',
  past_due: '결제 지연',
  expired: '만료됨',
};

export interface ShopSubscription {
  id: string;
  shop_id: string;
  status: SubscriptionStatus;
  current_period_end: string | null;
}
