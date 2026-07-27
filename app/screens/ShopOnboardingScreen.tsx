import { useState } from 'react';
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
import { SHOP_CATEGORIES } from '../types/shop';

export default function ShopOnboardingScreen() {
  const {
    name,
    category,
    phone,
    address,
    description,
    status,
    errorMessage,
    submittedShopId,
    setField,
    setCategory,
    reset,
    submit,
  } = useShopOnboardingStore();
  const [touched, setTouched] = useState(false);

  if (status === 'success') {
    return (
      <View style={styles.centered}>
        <Text style={styles.successTitle}>샵 등록 완료</Text>
        <Text style={styles.successBody}>
          "{name}" 샵이 등록되었습니다.{'\n'}샵 ID: {submittedShopId}
        </Text>
        <Pressable style={styles.secondaryButton} onPress={reset}>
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
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>샵 등록</Text>
        <Text style={styles.subtitle}>운영하실 샵의 기본 정보를 입력해주세요.</Text>

        <Field label="샵 이름 *">
          <TextInput
            style={styles.input}
            value={name}
            onChangeText={(value) => setField('name', value)}
            placeholder="예) 민욱 골프레슨"
            testID="shop-name-input"
          />
        </Field>

        <Field label="업종 *">
          <View style={styles.chipRow}>
            {SHOP_CATEGORIES.map((item) => (
              <Pressable
                key={item}
                style={[styles.chip, category === item && styles.chipSelected]}
                onPress={() => setCategory(item)}
                testID={`shop-category-${item}`}
              >
                <Text style={[styles.chipText, category === item && styles.chipTextSelected]}>
                  {item}
                </Text>
              </Pressable>
            ))}
          </View>
        </Field>

        <Field label="전화번호">
          <TextInput
            style={styles.input}
            value={phone}
            onChangeText={(value) => setField('phone', value)}
            placeholder="010-0000-0000"
            keyboardType="phone-pad"
            testID="shop-phone-input"
          />
        </Field>

        <Field label="주소">
          <TextInput
            style={styles.input}
            value={address}
            onChangeText={(value) => setField('address', value)}
            placeholder="샵 주소를 입력해주세요"
            testID="shop-address-input"
          />
        </Field>

        <Field label="소개">
          <TextInput
            style={[styles.input, styles.multiline]}
            value={description}
            onChangeText={(value) => setField('description', value)}
            placeholder="샵을 간단히 소개해주세요"
            multiline
            numberOfLines={4}
            testID="shop-description-input"
          />
        </Field>

        {touched && status === 'error' && errorMessage ? (
          <Text style={styles.errorText}>{errorMessage}</Text>
        ) : null}

        <Pressable
          style={[styles.submitButton, status === 'submitting' && styles.submitButtonDisabled]}
          disabled={status === 'submitting'}
          onPress={() => {
            setTouched(true);
            submit();
          }}
          testID="shop-submit-button"
        >
          {status === 'submitting' ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.submitButtonText}>등록하기</Text>
          )}
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: {
    padding: 24,
    paddingTop: 64,
    gap: 4,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 24,
  },
  field: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 6,
    color: '#333',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
  },
  multiline: {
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
    borderColor: '#ddd',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  chipSelected: {
    backgroundColor: '#111',
    borderColor: '#111',
  },
  chipText: {
    fontSize: 14,
    color: '#333',
  },
  chipTextSelected: {
    color: '#fff',
  },
  errorText: {
    color: '#d33',
    marginBottom: 12,
    fontSize: 13,
  },
  submitButton: {
    backgroundColor: '#111',
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 8,
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  successTitle: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 12,
  },
  successBody: {
    fontSize: 15,
    color: '#444',
    textAlign: 'center',
    marginBottom: 24,
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: '#111',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  secondaryButtonText: {
    fontWeight: '600',
  },
});
