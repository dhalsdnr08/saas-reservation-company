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
import { useShopOnboardingStore } from '../store/useShopOnboardingStore';
import { Shop, SHOP_CATEGORY_OPTIONS } from '../types/shop';
import { colors } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';
import { typography } from '../theme/typography';

// docs/legal/consent-templates.md "1. 샵 온보딩 화면" 문구 그대로 사용 (변경 시 두 곳 함께 수정)
const PRIVACY_CONSENT_TEXT =
  '[필수] 개인정보 수집·이용 동의 — 수집 목적: 샵 등록 및 서비스 제공, 수집 항목: 전화번호, 주소, 보유·이용 기간: 회원(샵) 탈퇴 시까지. 동의를 거부할 권리가 있으며, 동의 거부 시 샵 등록이 제한될 수 있습니다.';

interface ShopOnboardingScreenProps {
  onShopCreated?: (shop: Shop) => void;
}

export default function ShopOnboardingScreen({ onShopCreated }: ShopOnboardingScreenProps) {
  const { form, status, errorMessage, createdShopId, setField, submit, reset } =
    useShopOnboardingStore();

  const isSubmitting = status === 'submitting';

  if (status === 'success') {
    return (
      <View style={styles.centered} testID="shop-onboarding-success">
        <Text style={styles.successTitle}>샵 등록이 완료됐어요!</Text>
        {createdShopId ? (
          <Text style={styles.successSubtitle}>shop_id: {createdShopId}</Text>
        ) : null}
        {createdShopId && onShopCreated ? (
          <Pressable
            style={styles.submitButton}
            onPress={() =>
              onShopCreated({
                id: createdShopId,
                name: form.name,
                category: form.category,
                phone: form.phone.trim() || null,
                address: form.address.trim() || null,
                description: form.description.trim() || null,
              })
            }
            testID="go-to-reservation-calendar"
          >
            <Text style={styles.submitButtonText}>예약 캘린더로 이동</Text>
          </Pressable>
        ) : null}
        <Pressable style={styles.secondaryButton} onPress={reset} testID="register-another-shop">
          <Text style={styles.secondaryButtonText}>다른 샵 등록하기</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.container} testID="shop-onboarding-screen">
        <Text style={styles.title}>샵 등록</Text>
        <Text style={styles.subtitle}>예약을 받을 샵의 기본 정보를 입력해주세요.</Text>

        <Text style={styles.label}>샵 이름 *</Text>
        <TextInput
          style={styles.input}
          placeholder="예) 민욱 골프레슨"
          value={form.name}
          onChangeText={(text) => setField('name', text)}
          testID="shop-name-input"
        />

        <Text style={styles.label}>업종 *</Text>
        <View style={styles.chipRow}>
          {SHOP_CATEGORY_OPTIONS.map((option) => {
            const selected = form.category === option.value;
            return (
              <Pressable
                key={option.value}
                onPress={() => setField('category', option.value)}
                style={[styles.chip, selected && styles.chipSelected]}
                testID={`category-chip-${option.value}`}
              >
                <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.label}>전화번호</Text>
        <TextInput
          style={styles.input}
          placeholder="010-0000-0000"
          value={form.phone}
          onChangeText={(text) => setField('phone', text)}
          keyboardType="phone-pad"
          testID="shop-phone-input"
        />

        <Text style={styles.label}>주소</Text>
        <TextInput
          style={styles.input}
          placeholder="샵 주소를 입력해주세요"
          value={form.address}
          onChangeText={(text) => setField('address', text)}
          testID="shop-address-input"
        />

        <Text style={styles.label}>샵 소개</Text>
        <TextInput
          style={[styles.input, styles.multilineInput]}
          placeholder="고객에게 보여줄 소개 문구를 입력해주세요"
          value={form.description}
          onChangeText={(text) => setField('description', text)}
          multiline
          numberOfLines={4}
          testID="shop-description-input"
        />

        <ConsentCheckbox
          checked={form.agreedToPrivacy}
          onToggle={() => setField('agreedToPrivacy', !form.agreedToPrivacy)}
          label={PRIVACY_CONSENT_TEXT}
          testID="privacy-consent-checkbox"
        />

        {errorMessage ? (
          <Text style={styles.errorText} testID="shop-onboarding-error">
            {errorMessage}
          </Text>
        ) : null}

        <Pressable
          style={[
            styles.submitButton,
            (isSubmitting || !form.agreedToPrivacy) && styles.submitButtonDisabled,
          ]}
          onPress={submit}
          disabled={isSubmitting || !form.agreedToPrivacy}
          testID="submit-shop-onboarding"
        >
          {isSubmitting ? (
            <ActivityIndicator color={colors.surface} />
          ) : (
            <Text style={styles.submitButtonText}>등록하기</Text>
          )}
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  container: {
    padding: spacing.xxl - 4,
    paddingTop: 64,
    gap: spacing.xs,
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
  title: {
    fontSize: typography.display.fontSize,
    fontWeight: typography.display.fontWeight,
    letterSpacing: typography.display.letterSpacing,
    color: colors.ink900,
  },
  subtitle: {
    fontSize: typography.body.fontSize,
    color: colors.ink600,
    marginBottom: spacing.lg,
  },
  label: {
    fontSize: typography.label.fontSize,
    fontWeight: typography.label.fontWeight,
    color: colors.ink900,
    marginTop: spacing.md,
    marginBottom: spacing.sm - 2,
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
    minHeight: 90,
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
    backgroundColor: colors.ink900,
    borderColor: colors.ink900,
  },
  chipText: {
    fontSize: typography.caption.fontSize + 1,
    color: colors.ink600,
  },
  chipTextSelected: {
    color: colors.surface,
  },
  errorText: {
    color: colors.danger,
    fontSize: typography.caption.fontSize + 1,
    marginTop: spacing.lg,
  },
  submitButton: {
    marginTop: spacing.xxl - 4,
    backgroundColor: colors.ink900,
    borderRadius: radius.lg,
    paddingVertical: spacing.md + 2,
    alignItems: 'center',
    minHeight: 44,
    justifyContent: 'center',
  },
  submitButtonDisabled: {
    backgroundColor: colors.border,
  },
  submitButtonText: {
    color: colors.surface,
    fontSize: typography.label.fontSize + 1,
    fontWeight: typography.label.fontWeight,
  },
  successTitle: {
    fontSize: typography.title.fontSize + 1,
    fontWeight: typography.title.fontWeight,
    color: colors.ink900,
  },
  successSubtitle: {
    fontSize: typography.caption.fontSize + 1,
    color: colors.ink600,
  },
  secondaryButton: {
    marginTop: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    minHeight: 44,
    justifyContent: 'center',
  },
  secondaryButtonText: {
    fontSize: typography.label.fontSize,
    fontWeight: typography.label.fontWeight,
    color: colors.ink600,
  },
});
