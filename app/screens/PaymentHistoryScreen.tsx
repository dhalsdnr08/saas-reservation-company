import { useEffect } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { formatDateTimeShort } from '../lib/date';
import { usePaymentHistoryStore } from '../store/usePaymentHistoryStore';
import { PAYMENT_STATUS_LABEL, PaymentHistoryEntry } from '../types/payment';
import { Shop } from '../types/shop';
import { colors, shadow } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';
import { typography } from '../theme/typography';

interface PaymentHistoryScreenProps {
  shop: Shop;
  onBack: () => void;
}

// 매출/정산 데이터라 App.tsx가 role==='owner'일 때만 이 화면으로 라우팅한다(product-spec.md 역할표).
// payments 테이블 자체도 RLS로 오너 select만 허용되므로(0011), 직원 계정이 URL을 조작해도 데이터가 비어 보인다.
export default function PaymentHistoryScreen({ shop, onBack }: PaymentHistoryScreenProps) {
  const { payments, listStatus, listErrorMessage, refundingId, refundStatus, refundErrorMessage, fetchPayments, requestRefund } =
    usePaymentHistoryStore();

  useEffect(() => {
    fetchPayments(shop.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shop.id]);

  return (
    <View style={styles.flex}>
      <View style={styles.header}>
        <Pressable onPress={onBack} testID="payment-history-back" hitSlop={12}>
          <Text style={styles.backButtonText}>‹ 설정</Text>
        </Pressable>
        <Text style={styles.headerTitle}>결제 내역</Text>
        <Text style={styles.shopName}>{shop.name}</Text>
      </View>

      {listStatus === 'loading' ? (
        <ActivityIndicator style={styles.listLoading} />
      ) : listStatus === 'error' ? (
        <Text style={styles.errorText} testID="payment-history-error">
          {listErrorMessage}
        </Text>
      ) : payments.length === 0 ? (
        <View style={styles.emptyState} testID="payment-history-empty">
          <Text style={styles.emptyTitle}>아직 결제 내역이 없어요</Text>
          <Text style={styles.emptySubtitle}>고객이 결제를 완료하면 여기에서 확인할 수 있어요</Text>
        </View>
      ) : (
        <FlatList
          testID="payment-history-list"
          data={payments}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <PaymentCard
              payment={item}
              refunding={refundingId === item.id}
              refundStatus={refundStatus}
              refundErrorMessage={refundingId === item.id ? refundErrorMessage : null}
              onRequestRefund={() => requestRefund(shop.id, item.id)}
            />
          )}
        />
      )}
    </View>
  );
}

const STATUS_TONE: Record<string, 'neutral' | 'success' | 'danger'> = {
  pending: 'neutral',
  paid: 'success',
  failed: 'danger',
  cancelled: 'neutral',
  refund_requested: 'neutral',
  refunded: 'danger',
};

function PaymentCard({
  payment,
  refunding,
  refundStatus,
  refundErrorMessage,
  onRequestRefund,
}: {
  payment: PaymentHistoryEntry;
  refunding: boolean;
  refundStatus: 'idle' | 'submitting' | 'error';
  refundErrorMessage: string | null;
  onRequestRefund: () => void;
}) {
  const tone = STATUS_TONE[payment.status] ?? 'neutral';
  const canRequestRefund = payment.status === 'paid';

  return (
    <View style={styles.card} testID={`payment-card-${payment.id}`}>
      <View style={styles.cardTopRow}>
        <Text style={styles.cardCustomer}>{payment.reservations?.customer_name ?? '고객'}</Text>
        <View style={[styles.badge, styles[`badge_${tone}`]]}>
          <Text style={[styles.badgeText, styles[`badgeText_${tone}`]]}>{PAYMENT_STATUS_LABEL[payment.status]}</Text>
        </View>
      </View>
      <Text style={styles.cardService}>{payment.reservations?.service_name ?? ''}</Text>
      {payment.reservations?.start_at ? (
        <Text style={styles.cardMeta}>{formatDateTimeShort(payment.reservations.start_at)}</Text>
      ) : null}
      <Text style={styles.cardAmount}>{payment.amount.toLocaleString('ko-KR')}원</Text>

      {payment.status === 'failed' && payment.failed_reason ? (
        <Text style={styles.cardFailReason}>사유: {payment.failed_reason}</Text>
      ) : null}

      {canRequestRefund ? (
        <Pressable
          style={styles.refundButton}
          onPress={onRequestRefund}
          disabled={refunding && refundStatus === 'submitting'}
          testID={`payment-refund-button-${payment.id}`}
        >
          {refunding && refundStatus === 'submitting' ? (
            <ActivityIndicator size="small" color={colors.ink900} />
          ) : (
            <Text style={styles.refundButtonText}>환불 요청</Text>
          )}
        </Pressable>
      ) : null}

      {refunding && refundStatus === 'error' && refundErrorMessage ? (
        <Text style={styles.errorText} testID={`payment-refund-error-${payment.id}`}>
          {refundErrorMessage}
        </Text>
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
  listLoading: {
    marginTop: spacing.xxl - 4,
  },
  errorText: {
    color: colors.danger,
    fontSize: typography.caption.fontSize + 1,
    marginTop: spacing.lg,
    marginHorizontal: spacing.xxl - 4,
  },
  emptyState: {
    alignItems: 'center',
    marginTop: spacing.xxl + 4,
    paddingHorizontal: spacing.xxl,
    gap: spacing.sm,
  },
  emptyTitle: {
    fontSize: typography.title.fontSize - 1,
    fontWeight: typography.title.fontWeight,
    color: colors.ink900,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: typography.caption.fontSize + 1,
    color: colors.ink600,
    textAlign: 'center',
  },
  listContent: {
    paddingHorizontal: spacing.xxl - 4,
    paddingBottom: spacing.lg,
    gap: spacing.md,
  },
  card: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.lg - 2,
    marginBottom: spacing.md,
    gap: 2,
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardCustomer: {
    fontSize: typography.body.fontSize,
    fontWeight: '600',
    color: colors.ink900,
  },
  cardService: {
    fontSize: typography.caption.fontSize + 1,
    color: colors.ink600,
  },
  cardMeta: {
    fontSize: typography.caption.fontSize,
    color: colors.ink400,
  },
  cardAmount: {
    fontSize: typography.title.fontSize - 1,
    fontWeight: '700',
    color: colors.ink900,
    marginTop: spacing.xs,
  },
  cardFailReason: {
    fontSize: typography.caption.fontSize,
    color: colors.danger,
    marginTop: 2,
  },
  badge: {
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 2,
  },
  badge_neutral: {
    backgroundColor: colors.neutralSurface,
  },
  badge_success: {
    backgroundColor: colors.successTint,
  },
  badge_danger: {
    backgroundColor: colors.dangerTint,
  },
  badgeText: {
    fontSize: typography.micro.fontSize,
    fontWeight: '600',
  },
  badgeText_neutral: {
    color: colors.ink600,
  },
  badgeText_success: {
    color: colors.success,
  },
  badgeText_danger: {
    color: colors.danger,
  },
  refundButton: {
    marginTop: spacing.sm,
    alignSelf: 'flex-start',
    borderWidth: 1.5,
    borderColor: colors.ink900,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg - 2,
    paddingVertical: spacing.sm,
    minHeight: 44,
    justifyContent: 'center',
  },
  refundButtonText: {
    fontSize: typography.caption.fontSize + 1,
    fontWeight: '600',
    color: colors.ink900,
  },
});
