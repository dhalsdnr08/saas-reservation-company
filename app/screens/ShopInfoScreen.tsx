import { useEffect } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useShopInfoStore } from '../store/useShopInfoStore';
import { ShopRole } from '../store/useCurrentShopStore';
import { SHOP_CATEGORY_OPTIONS, Shop } from '../types/shop';
import { colors } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';
import { typography } from '../theme/typography';

interface ShopInfoScreenProps {
  shop: Shop;
  role: ShopRole;
  onBack: () => void;
  onShopUpdated: (fields: { name: string; phone: string; address: string; description: string }) => void;
}

export default function ShopInfoScreen({ shop, role, onBack, onShopUpdated }: ShopInfoScreenProps) {
  const { editing, form, status, errorMessage, startEditing, cancelEditing, setField, save } = useShopInfoStore();
  const categoryLabel = SHOP_CATEGORY_OPTIONS.find((option) => option.value === shop.category)?.label ?? shop.category;

  useEffect(() => {
    cancelEditing();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shop.id]);

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.header}>
        <Pressable onPress={onBack} testID="shop-info-back" hitSlop={12}>
          <Text style={styles.backButtonText}>‹ 설정</Text>
        </Pressable>
        <Text style={styles.headerTitle}>샵 정보</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Field label="샵 이름" value={shop.name} editing={editing} onChangeText={(text) => setField('name', text)} formValue={form.name} testID="shop-info-name" />
        <Text style={styles.label}>업종</Text>
        <Text style={styles.readonlyValue} testID="shop-info-category">
          {categoryLabel}
        </Text>

        <Field
          label="전화번호"
          value={shop.phone || '미입력'}
          editing={editing}
          onChangeText={(text) => setField('phone', text)}
          formValue={form.phone}
          placeholder="010-0000-0000"
          keyboardType="phone-pad"
          testID="shop-info-phone"
        />
        <Field
          label="주소"
          value={shop.address || '미입력'}
          editing={editing}
          onChangeText={(text) => setField('address', text)}
          formValue={form.address}
          placeholder="샵 주소"
          testID="shop-info-address"
        />
        <Field
          label="소개"
          value={shop.description || '미입력'}
          editing={editing}
          onChangeText={(text) => setField('description', text)}
          formValue={form.description}
          placeholder="샵 소개"
          multiline
          testID="shop-info-description"
        />

        {errorMessage ? (
          <Text style={styles.errorText} testID="shop-info-error">
            {errorMessage}
          </Text>
        ) : null}

        {role === 'owner' ? (
          editing ? (
            <View style={styles.editActions}>
              <Pressable style={styles.cancelButton} onPress={cancelEditing} testID="shop-info-cancel">
                <Text style={styles.cancelButtonText}>취소</Text>
              </Pressable>
              <Pressable
                style={[styles.submitButton, status === 'submitting' && styles.submitButtonDisabled]}
                onPress={() => save(shop.id, onShopUpdated)}
                disabled={status === 'submitting'}
                testID="shop-info-save"
              >
                {status === 'submitting' ? (
                  <ActivityIndicator color={colors.surface} />
                ) : (
                  <Text style={styles.submitButtonText}>저장</Text>
                )}
              </Pressable>
            </View>
          ) : (
            <Pressable
              style={[styles.submitButton, styles.singleButtonSpacing]}
              onPress={() => startEditing(shop)}
              testID="shop-info-edit"
            >
              <Text style={styles.submitButtonText}>수정</Text>
            </Pressable>
          )
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

interface FieldProps {
  label: string;
  value: string;
  formValue: string;
  editing: boolean;
  onChangeText: (text: string) => void;
  placeholder?: string;
  keyboardType?: 'default' | 'phone-pad';
  multiline?: boolean;
  testID: string;
}

function Field({ label, value, formValue, editing, onChangeText, placeholder, keyboardType, multiline, testID }: FieldProps) {
  return (
    <>
      <Text style={styles.label}>{label}</Text>
      {editing ? (
        <TextInput
          style={[styles.input, multiline && styles.multilineInput]}
          value={formValue}
          onChangeText={onChangeText}
          placeholder={placeholder}
          keyboardType={keyboardType}
          multiline={multiline}
          testID={testID}
        />
      ) : (
        <Text style={styles.readonlyValue} testID={testID}>
          {value}
        </Text>
      )}
    </>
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
  content: {
    paddingHorizontal: spacing.xxl - 4,
    paddingBottom: spacing.xxl,
    gap: spacing.xs,
  },
  label: {
    fontSize: typography.label.fontSize,
    fontWeight: typography.label.fontWeight,
    color: colors.ink900,
    marginTop: spacing.md,
    marginBottom: spacing.sm - 2,
  },
  readonlyValue: {
    fontSize: typography.body.fontSize,
    color: colors.ink600,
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
  errorText: {
    color: colors.danger,
    fontSize: typography.caption.fontSize + 1,
    marginTop: spacing.lg,
  },
  editActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xl,
  },
  cancelButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    paddingVertical: spacing.md + 2,
    alignItems: 'center',
    minHeight: 44,
    justifyContent: 'center',
  },
  cancelButtonText: {
    fontSize: typography.label.fontSize + 1,
    fontWeight: typography.label.fontWeight,
    color: colors.ink900,
  },
  submitButton: {
    flex: 1,
    backgroundColor: colors.ink900,
    borderRadius: radius.lg,
    paddingVertical: spacing.md + 2,
    alignItems: 'center',
    minHeight: 44,
    justifyContent: 'center',
  },
  singleButtonSpacing: {
    marginTop: spacing.xl,
  },
  submitButtonDisabled: {
    backgroundColor: colors.border,
  },
  submitButtonText: {
    color: colors.surface,
    fontSize: typography.label.fontSize + 1,
    fontWeight: typography.label.fontWeight,
  },
});
