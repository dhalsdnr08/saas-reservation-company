import { useEffect } from 'react';
import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import ConsentCheckbox from './ConsentCheckbox';
import { buildMockCheckoutUrl } from '../lib/mockPg';
import { usePaymentStore } from '../store/usePaymentStore';
import { colors, shadow } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';
import { typography } from '../theme/typography';

// docs/legal/consent-templates.md "8. 결제 연동 — 결제 처리 위탁" 문구 그대로 사용 (변경 시 두 곳 함께 수정)
const PAYMENT_CONSENT_TEXT =
  '[필수] 결제 처리를 위한 개인정보 제공(위탁)에 동의합니다 — 제공(위탁)받는 자: 결제대행사(PG사, 사업자 미정 — 실제 PG사 확정 시 상호로 갱신), 제공(위탁) 목적: 결제 처리 및 정산, 제공(위탁) 항목: 이름, 전화번호, 결제 금액, 보유 기간: 관계 법령(전자상거래법 등)에 따른 보관 기간 준수 또는 PG사 자체 정책에 따름. 동의하지 않으실 경우 결제를 진행할 수 없습니다.';

interface PaymentStepProps {
  reservationId: string;
  onPaid: () => void;
}

// 고객용 예약 신청 4단계(결제). "클라이언트 단독 처리 금지, 웹훅 서버 검증 필수" 원칙에 따라 이 컴포넌트는
// 결제 성공을 스스로 판단하지 않는다 — create_payment_intent로 시도를 시작하고, get_payment_status로
// 서버가 확정한 상태만 폴링해서 반영한다(usePaymentStore). 청구 금액은 항상 서버가 계산한
// intent.amount(services.price를 create_payment_intent RPC가 직접 조회한 값)만 표시한다.
export default function PaymentStep({ reservationId, onPaid }: PaymentStepProps) {
  const {
    intentStatus,
    intent,
    intentErrorMessage,
    paymentStatus,
    failedReason,
    agreedToConsent,
    consentStatus,
    consentErrorMessage,
    createIntent,
    startPolling,
    setAgreedToConsent,
    recordConsent,
    reset,
  } = usePaymentStore();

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

  const handlePay = async () => {
    if (!intent || !agreedToConsent) return;

    // 동의 시각을 서버(payments.customer_consented_at)에 먼저 기록한 뒤에만 체크아웃을 연다
    // (consent-templates.md 8절 "미동의 시 결제를 진행할 수 없습니다" — 클라이언트 버튼 비활성화뿐 아니라
    // 실제 결제 시도 전에 서버 기록이 먼저 성공해야 한다).
    const consented = await recordConsent();
    if (!consented) return;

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
          <ConsentCheckbox
            checked={agreedToConsent}
            onToggle={() => setAgreedToConsent(!agreedToConsent)}
            label={PAYMENT_CONSENT_TEXT}
            testID="payment-consent-checkbox"
          />

          {consentStatus === 'error' && consentErrorMessage ? (
            <Text style={styles.errorText} testID="payment-consent-error">
              {consentErrorMessage}
            </Text>
          ) : null}

          <Pressable
            style={[
              styles.primaryButton,
              (!agreedToConsent || consentStatus === 'recording') && styles.primaryButtonDisabled,
            ]}
            onPress={handlePay}
            disabled={!agreedToConsent || consentStatus === 'recording'}
            testID="payment-pay-button"
          >
            {consentStatus === 'recording' ? (
              <ActivityIndicator color={colors.surface} />
            ) : (
              <Text style={styles.primaryButtonText}>결제하기</Text>
            )}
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
    ...shadow.card,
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
  primaryButtonDisabled: {
    backgroundColor: colors.border,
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
