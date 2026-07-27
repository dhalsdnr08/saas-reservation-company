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
import { useShopOnboardingStore } from '../store/useShopOnboardingStore';
import { Shop, SHOP_CATEGORY_OPTIONS } from '../types/shop';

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
              onShopCreated({ id: createdShopId, name: form.name, category: form.category })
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

        {errorMessage ? (
          <Text style={styles.errorText} testID="shop-onboarding-error">
            {errorMessage}
          </Text>
        ) : null}

        <Pressable
          style={[styles.submitButton, isSubmitting && styles.submitButtonDisabled]}
          onPress={submit}
          disabled={isSubmitting}
          testID="submit-shop-onboarding"
        >
          {isSubmitting ? (
            <ActivityIndicator color="#fff" />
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
  },
  container: {
    padding: 24,
    paddingTop: 64,
    gap: 4,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#333',
    marginTop: 12,
    marginBottom: 6,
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
    minHeight: 90,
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
    backgroundColor: '#1a1a1a',
    borderColor: '#1a1a1a',
  },
  chipText: {
    fontSize: 13,
    color: '#333',
  },
  chipTextSelected: {
    color: '#fff',
  },
  errorText: {
    color: '#d32f2f',
    fontSize: 13,
    marginTop: 16,
  },
  submitButton: {
    marginTop: 24,
    backgroundColor: '#1a1a1a',
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  successTitle: {
    fontSize: 20,
    fontWeight: '700',
  },
  successSubtitle: {
    fontSize: 13,
    color: '#666',
  },
  secondaryButton: {
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#1a1a1a',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  secondaryButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
