import { useEffect } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { formatDateTimeShort } from '../lib/date';
import { buildWebBillingUrl } from '../lib/webBilling';
import { useSubscriptionStore } from '../store/useSubscriptionStore';
import { SUBSCRIPTION_STATUS_LABEL } from '../types/subscription';
import { Shop } from '../types/shop';
import { colors, shadow } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';
import { typography } from '../theme/typography';

interface SubscriptionScreenProps {
  shop: Shop;
  onBack: () => void;
}

const STATUS_TONE: Record<string, { bg: string; text: string }> = {
  // 2026-08-26 — accent가 더 이상 "대기/주목" 의미를 겸하지 않아(theme/colors.ts accent 주석 참고)
  // warning으로 교체. 이 화면의 레이아웃/구조는 이번 변경 범위 밖.
  trialing: { bg: colors.warningTint, text: colors.warning },
  active: { bg: colors.successTint, text: colors.success },
  past_due: { bg: colors.dangerTint, text: colors.danger },
  expired: { bg: colors.neutralSurface, text: colors.ink400 },
};

// App.tsx가 role==='owner'일 때만 이 화면으로 라우팅한다. shop_subscriptions도 RLS로 오너 select만
// 허용되므로(0011) 직원 계정으로는 데이터 자체가 조회되지 않는다.
export default function SubscriptionScreen({ shop, onBack }: SubscriptionScreenProps) {
  const { subscription, status, errorMessage, fetchSubscription } = useSubscriptionStore();

  useEffect(() => {
    fetchSubscription(shop.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shop.id]);

  const tone = subscription ? STATUS_TONE[subscription.status] : STATUS_TONE.trialing;
  const needsAction = subscription?.status === 'past_due' || subscription?.status === 'expired';

  return (
    <View style={styles.flex}>
      <View style={styles.header}>
        <Pressable onPress={onBack} testID="subscription-back" hitSlop={12}>
          <Text style={styles.backButtonText}>‹ 설정</Text>
        </Pressable>
        <Text style={styles.headerTitle}>구독 관리</Text>
        <Text style={styles.shopName}>{shop.name}</Text>
      </View>

      {status === 'loading' ? (
        <ActivityIndicator style={styles.loading} />
      ) : status === 'error' ? (
        <Text style={styles.errorText} testID="subscription-error">
          {errorMessage}
        </Text>
      ) : subscription ? (
        <View style={styles.content}>
          <View style={styles.card} testID="subscription-card">
            <View style={[styles.badge, { backgroundColor: tone.bg }]}>
              <Text style={[styles.badgeText, { color: tone.text }]} testID="subscription-status">
                {SUBSCRIPTION_STATUS_LABEL[subscription.status]}
              </Text>
            </View>
            {subscription.current_period_end ? (
              <Text style={styles.periodText}>
                {subscription.status === 'trialing' ? '체험 종료일' : '다음 결제일'}:{' '}
                {formatDateTimeShort(subscription.current_period_end)}
              </Text>
            ) : null}
            {needsAction ? (
              <Text style={styles.warningText}>
                구독이 {subscription.status === 'expired' ? '만료됐어요' : '결제 지연 상태예요'}. 웹에서 결제를 완료해주세요.
              </Text>
            ) : null}
          </View>

          <Text style={styles.caption}>
            구독 결제는 앱에서 진행할 수 없어요. 아래 버튼으로 웹 결제 페이지로 이동해주세요.
          </Text>

          <Pressable
            style={styles.primaryButton}
            onPress={() => Linking.openURL(buildWebBillingUrl(shop.id)).catch(() => {})}
            testID="subscription-web-billing-button"
          >
            <Text style={styles.primaryButtonText}>웹에서 결제 관리하기</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    paddingTop: 64,
    paddingHorizontal: spacing.xxl - 4,
    paddingBottom: spacing.md,
    gap: spacing.xs,
  },
  backButtonText: {
    fontSize: typography.caption.fontSize + 1,
    color: colors.ink600,
  },
  headerTitle: {
    fontSize: typography.display.fontSize,
    fontWeight: typography.display.fontWeight,
    letterSpacing: typography.display.letterSpacing,
    color: colors.ink900,
  },
  shopName: {
    fontSize: typography.body.fontSize,
    color: colors.ink600,
  },
  loading: {
    marginTop: spacing.xxl - 4,
  },
  errorText: {
    color: colors.danger,
    fontSize: typography.caption.fontSize + 1,
    marginTop: spacing.lg,
    marginHorizontal: spacing.xxl - 4,
  },
  content: {
    paddingHorizontal: spacing.xxl - 4,
    gap: spacing.md,
  },
  card: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.sm,
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  badge: {
    alignSelf: 'flex-start',
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  badgeText: {
    fontSize: typography.caption.fontSize + 1,
    fontWeight: '600',
  },
  periodText: {
    fontSize: typography.body.fontSize,
    color: colors.ink600,
  },
  warningText: {
    fontSize: typography.caption.fontSize + 1,
    color: colors.danger,
  },
  caption: {
    fontSize: typography.caption.fontSize + 1,
    color: colors.ink400,
  },
  primaryButton: {
    backgroundColor: colors.accent,
    borderRadius: radius.lg,
    paddingVertical: spacing.md + 2,
    alignItems: 'center',
    minHeight: 44,
    justifyContent: 'center',
  },
  primaryButtonText: {
    color: colors.surface,
    fontSize: typography.label.fontSize + 1,
    fontWeight: typography.label.fontWeight,
  },
});
