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
import { formatDateKeyLabel, shiftDateKey, todayDateKey } from '../lib/date';
import { buildTimeSlotOptions } from '../lib/reservationSlots';
import { useCustomerReservationRequestStore } from '../store/useCustomerReservationRequestStore';
import { DURATION_OPTIONS } from '../types/reservation';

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
    serviceName,
    durationMinutes,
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
    loadShopProfile,
    setServiceName,
    setDurationMinutes,
    goToStep2,
    selectDate,
    fetchSlots,
    selectTime,
    goToStep3,
    goBackToStep,
    setCustomerField,
    setAgreedToPrivacy,
    submitRequest,
    reset,
  } = useCustomerReservationRequestStore();

  useEffect(() => {
    loadShopProfile(shopId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shopId]);

  useEffect(() => {
    if (step === 2) {
      fetchSlots(shopId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, shopId]);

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

  const timeOptions = buildTimeSlotOptions(slots, selectedDate, durationMinutes);

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.container} testID="customer-reservation-screen">
        <StepIndicator step={step} />

        <Text style={styles.shopName}>{shopProfile.name}</Text>
        <Text style={styles.shopCategory}>{SHOP_CATEGORY_LABEL[shopProfile.category] ?? shopProfile.category}</Text>

        {step === 1 ? (
          <View style={styles.stepBody}>
            <Text style={styles.label}>어떤 서비스를 예약하실래요? *</Text>
            <TextInput
              style={styles.input}
              placeholder="예) 개인레슨 1회"
              value={serviceName}
              onChangeText={setServiceName}
              testID="service-name-input"
            />

            <Text style={styles.label}>소요 시간 *</Text>
            <View style={styles.chipRow}>
              {DURATION_OPTIONS.map((option) => {
                const selected = durationMinutes === option.minutes;
                return (
                  <Pressable
                    key={option.minutes}
                    onPress={() => setDurationMinutes(option.minutes)}
                    style={[styles.chip, selected && styles.chipSelected]}
                    testID={`duration-chip-${option.minutes}`}
                  >
                    <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{option.label}</Text>
                  </Pressable>
                );
              })}
            </View>

            <Pressable
              style={[styles.primaryButton, !serviceName.trim() && styles.primaryButtonDisabled]}
              onPress={goToStep2}
              disabled={!serviceName.trim()}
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
              <Text style={styles.summaryText}>{serviceName}</Text>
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

            <Pressable
              style={styles.consentRow}
              onPress={() => setAgreedToPrivacy(!agreedToPrivacy)}
              testID="privacy-consent-checkbox"
            >
              <View style={[styles.checkbox, agreedToPrivacy && styles.checkboxChecked]}>
                {agreedToPrivacy ? <Text style={styles.checkboxMark}>✓</Text> : null}
              </View>
              <Text style={styles.consentText}>{PRIVACY_CONSENT_TEXT}</Text>
            </Pressable>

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
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.primaryButtonText}>예약 신청하기</Text>
                )}
              </Pressable>
            </View>
          </View>
        ) : null}

        {step === 4 ? (
          <View style={styles.stepBody} testID="reservation-complete">
            <View style={styles.successCircle}>
              <Text style={styles.successCheck}>✓</Text>
            </View>
            <Text style={styles.successTitle}>예약 신청이 접수됐어요</Text>
            <Text style={styles.successSubtitle}>
              사장님이 확인하면 알려드릴게요. 확정되기 전까지는 "대기중" 상태예요.
            </Text>

            <View style={styles.summaryCard}>
              <Text style={styles.summaryText}>{serviceName}</Text>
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

function StepIndicator({ step }: { step: number }) {
  return (
    <View style={styles.stepIndicator} testID="step-indicator">
      {[1, 2, 3, 4].map((dotStep) => (
        <View
          key={dotStep}
          style={[
            styles.stepDot,
            dotStep === step && styles.stepDotCurrent,
            dotStep < step && styles.stepDotDone,
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  container: {
    padding: 24,
    paddingTop: 64,
    gap: 4,
  },
  stepIndicator: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 16,
  },
  stepDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    borderWidth: 1,
    borderColor: '#ccc',
  },
  stepDotDone: {
    backgroundColor: '#1a1a1a',
    borderColor: '#1a1a1a',
  },
  stepDotCurrent: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FF8A3D',
    borderColor: '#FF8A3D',
  },
  shopName: {
    fontSize: 20,
    fontWeight: '700',
  },
  shopCategory: {
    fontSize: 13,
    color: '#666',
    marginBottom: 16,
  },
  stepBody: {
    gap: 4,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#333',
    marginTop: 12,
    marginBottom: 6,
  },
  caption: {
    fontSize: 12,
    color: '#888',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
  },
  multilineInput: {
    minHeight: 70,
    textAlignVertical: 'top',
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  chipSelected: {
    backgroundColor: '#FF8A3D',
    borderColor: '#FF8A3D',
  },
  chipText: {
    fontSize: 13,
    color: '#333',
  },
  chipTextSelected: {
    color: '#fff',
  },
  dateStrip: {
    flexGrow: 0,
    marginBottom: 8,
  },
  dateChip: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    marginRight: 8,
  },
  dateChipSelected: {
    backgroundColor: '#1a1a1a',
    borderColor: '#1a1a1a',
  },
  dateChipText: {
    fontSize: 13,
    color: '#333',
  },
  dateChipTextSelected: {
    color: '#fff',
  },
  slotsLoading: {
    marginVertical: 16,
  },
  slotGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  slot: {
    width: '22%',
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  slotDisabled: {
    backgroundColor: '#f1f1f1',
    borderColor: '#f1f1f1',
  },
  slotSelected: {
    backgroundColor: '#FF8A3D',
    borderColor: '#FF8A3D',
  },
  slotText: {
    fontSize: 13,
    color: '#333',
  },
  slotTextDisabled: {
    color: '#aaa',
    textDecorationLine: 'line-through',
  },
  slotTextSelected: {
    color: '#fff',
    fontWeight: '700',
  },
  stepActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 20,
  },
  textButton: {
    paddingVertical: 14,
    paddingHorizontal: 4,
  },
  textButtonLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#666',
  },
  primaryButton: {
    marginTop: 20,
    backgroundColor: '#FF8A3D',
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
  },
  primaryButtonGrow: {
    flex: 1,
    marginTop: 0,
  },
  primaryButtonDisabled: {
    opacity: 0.5,
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  secondaryButton: {
    marginTop: 8,
    borderWidth: 1,
    borderColor: '#1a1a1a',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    alignSelf: 'flex-start',
  },
  secondaryButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  summaryCard: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 12,
    padding: 14,
    gap: 4,
    marginBottom: 12,
  },
  summaryText: {
    fontSize: 14,
    color: '#333',
  },
  summaryEditText: {
    fontSize: 12,
    color: '#FF8A3D',
    fontWeight: '600',
    marginTop: 4,
  },
  errorText: {
    color: '#d32f2f',
    fontSize: 13,
    marginTop: 12,
  },
  consentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginTop: 16,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#999',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  checkboxChecked: {
    backgroundColor: '#FF8A3D',
    borderColor: '#FF8A3D',
  },
  checkboxMark: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '700',
  },
  consentText: {
    flex: 1,
    fontSize: 12,
    color: '#555',
    lineHeight: 18,
  },
  successCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#d4edda',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginTop: 12,
  },
  successCheck: {
    fontSize: 24,
    color: '#2e7d32',
    fontWeight: '700',
  },
  successTitle: {
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 12,
  },
  successSubtitle: {
    fontSize: 13,
    color: '#666',
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 16,
  },
});
