import { useEffect } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { buildMockCheckoutUrl } from '../lib/mockPg';
import { usePaymentStore } from '../store/usePaymentStore';
import { colors } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';
import { typography } from '../theme/typography';

interface PaymentStepProps {
  reservationId: string;
  onPaid: () => void;
}

// 고객용 예약 신청 4단계(결제). "클라이언트 단독 처리 금지, 웹훅 서버 검증 필수" 원칙에 따라 이 컴포넌트는
// 결제 성공을 스스로 판단하지 않는다 — create_payment_intent로 시도를 시작하고, get_payment_status로
// 서버가 확정한 상태만 폴링해서 반영한다(usePaymentStore). 청구 금액은 항상 서버가 계산한
// intent.amount(services.price를 create_payment_intent RPC가 직접 조회한 값)만 표시한다.
export default function PaymentStep({ reservationId, onPaid }: PaymentStepProps) {
  const { intentStatus, intent, intentErrorMessage, paymentStatus, failedReason, createIntent, startPolling, reset } =
    usePaymentStore();

  useEffect(() => {
    createIntent(reservationId);
    return () => reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reservationId]);

  useEffect(() => {
    if (intentStatus === 'ready') startPolling();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [intentStatus]);

  useEffect(() => {
    if (paymentStatus === 'paid') onPaid();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paymentStatus]);

  const handlePay = () => {
    if (!intent) return;
    const url = buildMockCheckoutUrl({
      pgOrderId: intent.pg_order_id,
      amount: intent.amount,
      currency: intent.currency,
      shopName: intent.shop_name,
    });
    // 실제 PG 연동 전(자리표시자 URL)이라 열기 실패는 조용히 무시한다 — 실패해도 아래 폴링으로
    // 서버 상태가 바뀌면(예: 테스트/시뮬레이션 웹훅) 화면이 그대로 반영된다.
    Linking.openURL(url).catch(() => {});
  };

  const handleRetry = () => createIntent(reservationId);

  if (intentStatus === 'creating' || intentStatus === 'idle') {
    return (
      <View style={styles.stepBody} testID="payment-step">
        <ActivityIndicator style={styles.spinner} />
        <Text style={styles.caption}>결제 정보를 준비하고 있어요…</Text>
      </View>
    );
  }

  if (intentStatus === 'error') {
    return (
      <View style={styles.stepBody} testID="payment-step">
        <Text style={styles.errorText} testID="payment-intent-error">
          {intentErrorMessage}
        </Text>
        <Pressable style={styles.primaryButton} onPress={handleRetry} testID="payment-retry-button">
          <Text style={styles.primaryButtonText}>다시 시도</Text>
        </Pressable>
      </View>
    );
  }

  if (!intent) return null;

  return (
    <View style={styles.stepBody} testID="payment-step">
      <View style={styles.summaryCard}>
        <Text style={styles.label}>결제 금액</Text>
        <Text style={styles.amountText} testID="payment-amount">
          {intent.amount.toLocaleString('ko-KR')}원
        </Text>
        <Text style={styles.caption}>{intent.shop_name}</Text>
      </View>

      {paymentStatus === 'pending' ? (
        <>
          <Pressable style={styles.primaryButton} onPress={handlePay} testID="payment-pay-button">
            <Text style={styles.primaryButtonText}>결제하기</Text>
          </Pressable>
          <View style={styles.pendingRow} testID="payment-status-pending">
            <ActivityIndicator size="small" />
            <Text style={styles.caption}>결제 결과를 확인하는 중이에요. 결제 완료 후 자동으로 다음 화면으로 넘어가요.</Text>
          </View>
        </>
      ) : null}

      {paymentStatus === 'failed' || paymentStatus === 'cancelled' ? (
        <View testID="payment-status-failed">
          <Text style={styles.errorText}>
            {paymentStatus === 'failed' ? failedReason ?? '결제에 실패했어요.' : '결제가 취소됐어요.'}
          </Text>
          <Pressable style={styles.primaryButton} onPress={handleRetry} testID="payment-retry-button">
            <Text style={styles.primaryButtonText}>다시 결제하기</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  stepBody: {
    gap: spacing.xs,
  },
  spinner: {
    marginVertical: spacing.lg,
  },
  label: {
    fontSize: typography.label.fontSize,
    fontWeight: typography.label.fontWeight,
    color: colors.ink900,
  },
  caption: {
    fontSize: typography.caption.fontSize,
    color: colors.ink400,
  },
  amountText: {
    fontSize: typography.title.fontSize + 4,
    fontWeight: '700',
    color: colors.ink900,
    marginVertical: spacing.xs,
  },
  summaryCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.lg - 2,
    gap: spacing.xs,
    marginBottom: spacing.md,
    backgroundColor: colors.surface,
  },
  pendingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.lg,
  },
  primaryButton: {
    marginTop: spacing.xl,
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
  errorText: {
    color: colors.danger,
    fontSize: typography.caption.fontSize + 1,
    marginTop: spacing.md,
  },
});
