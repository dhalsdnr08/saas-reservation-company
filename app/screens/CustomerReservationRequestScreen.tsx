import { useEffect } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import ConsentCheckbox from '../components/ConsentCheckbox';
import { formatDateKeyLabel, shiftDateKey, todayDateKey } from '../lib/date';
import { formatPriceWon } from '../lib/format';
import { buildTimeSlotOptions } from '../lib/reservationSlots';
import PaymentStep from '../components/PaymentStep';
import { useCustomerReservationRequestStore } from '../store/useCustomerReservationRequestStore';
import { colors, shadow } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';
import { typography } from '../theme/typography';

const SHOP_CATEGORY_LABEL: Record<string, string> = {
  golf_lesson: '골프레슨',
  skin_care: '피부관리',
  eyebrow_studio: '눈썹스튜디오',
  etc: '기타',
};

const NEXT_14_DAYS = Array.from({ length: 14 }, (_, i) => shiftDateKey(todayDateKey(), i));

// docs/legal/consent-templates.md "2. 고객용 예약 신청 화면" 문구 그대로 사용 (변경 시 두 곳 함께 수정)
const PRIVACY_CONSENT_TEXT =
  '[필수] 개인정보 수집·이용에 동의합니다 — 수집 목적: 예약 신청 확인 및 안내, 수집 항목: 이름, 전화번호(및 메모 입력 시 그 내용), 보유 기간: 예약일로부터 [N]년(또는 예약 취소/완료 후 [N]일). 위 사항에 동의하지 않으실 경우 예약 신청이 제한됩니다.';

interface CustomerReservationRequestScreenProps {
  shopId: string;
}

export default function CustomerReservationRequestScreen({
  shopId,
}: CustomerReservationRequestScreenProps) {
  const {
    step,
    shopProfileStatus,
    shopProfile,
    shopProfileError,
    serviceOptions,
    servicesStatus,
    servicesError,
    selectedServiceId,
    selectedDate,
    slots,
    slotsStatus,
    slotsError,
    selectedTime,
    customerName,
    customerPhone,
    memo,
    agreedToPrivacy,
    submitStatus,
    submitErrorMessage,
    reservationId,
    paymentRequired,
    loadShopProfile,
    fetchServiceOptions,
    selectService,
    goToStep2,
    selectDate,
    fetchSlots,
    selectTime,
    goToStep3,
    goBackToStep,
    setCustomerField,
    setAgreedToPrivacy,
    submitRequest,
    goToPaymentSuccessStep,
    reset,
  } = useCustomerReservationRequestStore();

  useEffect(() => {
    loadShopProfile(shopId);
    fetchServiceOptions(shopId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shopId]);

  useEffect(() => {
    if (step === 2) {
      fetchSlots(shopId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, shopId]);

  const selectedService = serviceOptions.find((item) => item.id === selectedServiceId) ?? null;

  if (shopProfileStatus === 'loading' || shopProfileStatus === 'idle') {
    return (
      <View style={styles.centered} testID="customer-reservation-loading">
        <ActivityIndicator />
      </View>
    );
  }

  if (shopProfileStatus === 'error' || !shopProfile) {
    return (
      <View style={styles.centered} testID="customer-reservation-error">
        <Text style={styles.errorText}>{shopProfileError}</Text>
      </View>
    );
  }

  const timeOptions = selectedService
    ? buildTimeSlotOptions(slots, selectedDate, selectedService.duration_minutes)
    : [];

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} testID="customer-reservation-screen">
        <StepIndicator step={step} totalSteps={paymentRequired ? 5 : 4} />

        <Text style={styles.shopName}>{shopProfile.name}</Text>
        <Text style={styles.shopCategory}>{SHOP_CATEGORY_LABEL[shopProfile.category] ?? shopProfile.category}</Text>

        {step === 1 ? (
          <View style={styles.stepBody}>
            <Text style={styles.label}>어떤 서비스를 예약하실래요? *</Text>

            {servicesStatus === 'loading' ? (
              <ActivityIndicator style={styles.slotsLoading} />
            ) : servicesStatus === 'error' ? (
              <View>
                <Text style={styles.errorText} testID="services-error">
                  {servicesError}
                </Text>
                <Pressable
                  style={styles.secondaryButton}
                  onPress={() => fetchServiceOptions(shopId)}
                  testID="services-retry-button"
                >
                  <Text style={styles.secondaryButtonText}>다시 시도</Text>
                </Pressable>
              </View>
            ) : serviceOptions.length === 0 ? (
              <Text style={styles.caption} testID="services-empty">
                아직 예약 가능한 서비스가 없어요. 잠시 후 다시 시도해주세요.
              </Text>
            ) : (
              <View style={styles.chipRow}>
                {serviceOptions.map((service) => {
                  const selected = selectedServiceId === service.id;
                  return (
                    <Pressable
                      key={service.id}
                      onPress={() => selectService(service.id)}
                      style={[styles.chip, selected && styles.chipSelected]}
                      testID={`service-chip-${service.id}`}
                    >
                      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                        {service.name} · {service.duration_minutes}분 · {formatPriceWon(service.price)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}

            <Pressable
              style={[styles.primaryButton, !selectedServiceId && styles.primaryButtonDisabled]}
              onPress={goToStep2}
              disabled={!selectedServiceId}
              testID="step1-next-button"
            >
              <Text style={styles.primaryButtonText}>다음</Text>
            </Pressable>
          </View>
        ) : null}

        {step === 2 ? (
          <View style={styles.stepBody}>
            <Text style={styles.label}>날짜를 선택해주세요 *</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.dateStrip}>
              {NEXT_14_DAYS.map((dateKey) => {
                const selected = dateKey === selectedDate;
                return (
                  <Pressable
                    key={dateKey}
                    onPress={() => selectDate(shopId, dateKey)}
                    style={[styles.dateChip, selected && styles.dateChipSelected]}
                    testID={`date-chip-${dateKey}`}
                  >
                    <Text style={[styles.dateChipText, selected && styles.dateChipTextSelected]}>
                      {formatDateKeyLabel(dateKey)}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <Text style={styles.label}>시간을 선택해주세요 *</Text>
            <Text style={styles.caption}>회색은 이미 예약된 시간이에요</Text>

            {slotsStatus === 'loading' ? (
              <ActivityIndicator style={styles.slotsLoading} />
            ) : slotsStatus === 'error' ? (
              <View>
                <Text style={styles.errorText} testID="slots-error">
                  {slotsError}
                </Text>
                <Pressable
                  style={styles.secondaryButton}
                  onPress={() => fetchSlots(shopId)}
                  testID="slots-retry-button"
                >
                  <Text style={styles.secondaryButtonText}>다시 시도</Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.slotGrid}>
                {timeOptions.map((option) => {
                  const selected = selectedTime === option.time;
                  return (
                    <Pressable
                      key={option.time}
                      disabled={option.disabled}
                      onPress={() => selectTime(option.time)}
                      style={[
                        styles.slot,
                        option.disabled && styles.slotDisabled,
                        selected && styles.slotSelected,
                      ]}
                      testID={`time-slot-${option.time}`}
                    >
                      <Text
                        style={[
                          styles.slotText,
                          option.disabled && styles.slotTextDisabled,
                          selected && styles.slotTextSelected,
                        ]}
                      >
                        {option.time}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}

            <View style={styles.stepActions}>
              <Pressable style={styles.textButton} onPress={() => goBackToStep(1)} testID="step2-back-button">
                <Text style={styles.textButtonLabel}>이전</Text>
              </Pressable>
              <Pressable
                style={[styles.primaryButton, styles.primaryButtonGrow, !selectedTime && styles.primaryButtonDisabled]}
                onPress={goToStep3}
                disabled={!selectedTime}
                testID="step2-next-button"
              >
                <Text style={styles.primaryButtonText}>다음</Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        {step === 3 ? (
          <View style={styles.stepBody}>
            <View style={styles.summaryCard} testID="reservation-summary">
              <Text style={styles.summaryText}>{selectedService?.name}</Text>
              <Text style={styles.summaryText}>
                {formatDateKeyLabel(selectedDate)} {selectedTime}
              </Text>
              <Pressable onPress={() => goBackToStep(1)} testID="summary-edit-link">
                <Text style={styles.summaryEditText}>수정</Text>
              </Pressable>
            </View>

            <Text style={styles.label}>이름 *</Text>
            <TextInput
              style={styles.input}
              placeholder="예) 홍길동"
              value={customerName}
              onChangeText={(text) => setCustomerField('customerName', text)}
              testID="customer-name-input"
            />

            <Text style={styles.label}>전화번호 *</Text>
            <TextInput
              style={styles.input}
              placeholder="010-0000-0000"
              value={customerPhone}
              onChangeText={(text) => setCustomerField('customerPhone', text)}
              keyboardType="phone-pad"
              testID="customer-phone-input"
            />

            <Text style={styles.label}>메모</Text>
            <TextInput
              style={[styles.input, styles.multilineInput]}
              placeholder="사장님께 전달할 말이 있다면 남겨주세요"
              value={memo}
              onChangeText={(text) => setCustomerField('memo', text)}
              multiline
              numberOfLines={3}
              testID="customer-memo-input"
            />

            <ConsentCheckbox
              checked={agreedToPrivacy}
              onToggle={() => setAgreedToPrivacy(!agreedToPrivacy)}
              label={PRIVACY_CONSENT_TEXT}
              testID="privacy-consent-checkbox"
            />

            {submitErrorMessage ? (
              <Text style={styles.errorText} testID="submit-error">
                {submitErrorMessage}
              </Text>
            ) : null}

            <View style={styles.stepActions}>
              <Pressable style={styles.textButton} onPress={() => goBackToStep(2)} testID="step3-back-button">
                <Text style={styles.textButtonLabel}>이전</Text>
              </Pressable>
              <Pressable
                style={[
                  styles.primaryButton,
                  styles.primaryButtonGrow,
                  (submitStatus === 'submitting' || !agreedToPrivacy) && styles.primaryButtonDisabled,
                ]}
                onPress={() => submitRequest(shopId)}
                disabled={submitStatus === 'submitting' || !agreedToPrivacy}
                testID="submit-request-button"
              >
                {submitStatus === 'submitting' ? (
                  <ActivityIndicator color={colors.surface} />
                ) : (
                  <Text style={styles.primaryButtonText}>예약 신청하기</Text>
                )}
              </Pressable>
            </View>
          </View>
        ) : null}

        {step === 4 && reservationId ? (
          <PaymentStep
            reservationId={reservationId}
            onPaid={goToPaymentSuccessStep}
            orderName={selectedService?.name}
            customerName={customerName}
            customerPhone={customerPhone}
          />
        ) : null}

        {step === 5 ? (
          <View style={styles.stepBody} testID="reservation-complete">
            <View style={styles.successCircle}>
              <Text style={styles.successCheck}>✓</Text>
            </View>
            <Text style={styles.successTitle}>예약 신청이 접수됐어요</Text>
            <Text style={styles.successSubtitle}>
              사장님이 확인하면 알려드릴게요. 확정되기 전까지는 "대기중" 상태예요.
            </Text>

            <View style={styles.summaryCard}>
              <Text style={styles.summaryText}>{selectedService?.name}</Text>
              <Text style={styles.summaryText}>
                {formatDateKeyLabel(selectedDate)} {selectedTime}
              </Text>
              <Text style={styles.summaryText}>
                {customerName} · {customerPhone}
              </Text>
            </View>

            <Pressable style={styles.primaryButton} onPress={reset} testID="complete-confirm-button">
              <Text style={styles.primaryButtonText}>확인</Text>
            </Pressable>
          </View>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function StepIndicator({ step, totalSteps }: { step: number; totalSteps: number }) {
  // 결제 없이(무료 서비스) 3단계에서 바로 완료로 건너뛴 경우, 남은 dot을 모두 "완료"로 보여준다.
  const displayStep = Math.min(step, totalSteps);

  return (
    <View style={styles.stepIndicator} testID="step-indicator">
      {Array.from({ length: totalSteps }, (_, i) => i + 1).map((dotStep) => (
        <View
          key={dotStep}
          style={[
            styles.stepDot,
            dotStep === displayStep && styles.stepDotCurrent,
            dotStep < displayStep && styles.stepDotDone,
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xxl - 4,
    gap: spacing.md,
    backgroundColor: colors.bg,
  },
  container: {
    padding: spacing.xxl - 4,
    paddingTop: 64,
    gap: spacing.xs,
    backgroundColor: colors.bg,
  },
  stepIndicator: {
    flexDirection: 'row',
    gap: spacing.sm - 2,
    marginBottom: spacing.lg,
  },
  stepDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    borderWidth: 1,
    borderColor: colors.border,
  },
  stepDotDone: {
    backgroundColor: colors.ink900,
    borderColor: colors.ink900,
  },
  stepDotCurrent: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  shopName: {
    fontSize: typography.title.fontSize + 1,
    fontWeight: typography.title.fontWeight,
    color: colors.ink900,
  },
  shopCategory: {
    fontSize: typography.caption.fontSize + 1,
    color: colors.ink600,
    marginBottom: spacing.lg,
  },
  stepBody: {
    gap: spacing.xs,
  },
  label: {
    fontSize: typography.label.fontSize,
    fontWeight: typography.label.fontWeight,
    color: colors.ink900,
    marginTop: spacing.md,
    marginBottom: spacing.sm - 2,
  },
  caption: {
    fontSize: typography.caption.fontSize,
    color: colors.ink400,
    marginBottom: spacing.sm,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    fontSize: typography.body.fontSize,
    color: colors.ink900,
    backgroundColor: colors.surface,
  },
  multilineInput: {
    minHeight: 70,
    textAlignVertical: 'top',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.lg - 2,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
  },
  chipSelected: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  chipText: {
    fontSize: typography.caption.fontSize + 1,
    color: colors.ink600,
  },
  chipTextSelected: {
    color: colors.surface,
  },
  dateStrip: {
    flexGrow: 0,
    marginBottom: spacing.sm,
  },
  dateChip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.lg - 2,
    paddingVertical: spacing.sm + 2,
    marginRight: spacing.sm,
    backgroundColor: colors.surface,
  },
  dateChipSelected: {
    backgroundColor: colors.ink900,
    borderColor: colors.ink900,
  },
  dateChipText: {
    fontSize: typography.caption.fontSize + 1,
    color: colors.ink600,
  },
  dateChipTextSelected: {
    color: colors.surface,
  },
  slotsLoading: {
    marginVertical: spacing.lg,
  },
  slotGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  slot: {
    width: '22%',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
    backgroundColor: colors.surface,
  },
  slotDisabled: {
    backgroundColor: colors.neutralSurface,
    borderColor: colors.neutralSurface,
  },
  slotSelected: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  slotText: {
    fontSize: typography.caption.fontSize + 1,
    color: colors.ink600,
  },
  slotTextDisabled: {
    color: colors.ink400,
    textDecorationLine: 'line-through',
  },
  slotTextSelected: {
    color: colors.surface,
    fontWeight: '700',
  },
  stepActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginTop: spacing.xl,
  },
  textButton: {
    paddingVertical: spacing.md + 2,
    paddingHorizontal: spacing.xs,
    minHeight: 44,
    justifyContent: 'center',
  },
  textButtonLabel: {
    fontSize: typography.body.fontSize - 1,
    fontWeight: '600',
    color: colors.ink600,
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
  primaryButtonGrow: {
    flex: 1,
    marginTop: 0,
  },
  primaryButtonDisabled: {
    backgroundColor: colors.border,
  },
  primaryButtonText: {
    color: colors.surface,
    fontSize: typography.label.fontSize + 1,
    fontWeight: typography.label.fontWeight,
  },
  secondaryButton: {
    marginTop: spacing.sm,
    borderWidth: 1.5,
    borderColor: colors.accent,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    alignSelf: 'flex-start',
    minHeight: 44,
    justifyContent: 'center',
  },
  secondaryButtonText: {
    fontSize: typography.body.fontSize - 1,
    fontWeight: '600',
    color: colors.accent,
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
  summaryText: {
    fontSize: typography.body.fontSize - 1,
    color: colors.ink900,
  },
  summaryEditText: {
    fontSize: typography.caption.fontSize,
    color: colors.accent,
    fontWeight: '600',
    marginTop: spacing.xs,
  },
  errorText: {
    color: colors.danger,
    fontSize: typography.caption.fontSize + 1,
    marginTop: spacing.md,
  },
  successCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.successTint,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginTop: spacing.md,
  },
  successCheck: {
    fontSize: typography.title.fontSize + 5,
    color: colors.success,
    fontWeight: '700',
  },
  successTitle: {
    fontSize: typography.title.fontSize - 1,
    fontWeight: typography.title.fontWeight,
    color: colors.ink900,
    textAlign: 'center',
    marginTop: spacing.md,
  },
  successSubtitle: {
    fontSize: typography.caption.fontSize + 1,
    color: colors.ink600,
    textAlign: 'center',
    marginTop: spacing.sm - 2,
    marginBottom: spacing.lg,
  },
});
