import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useShopInfoStore } from '../store/useShopInfoStore';
import { ShopRole } from '../store/useCurrentShopStore';
import { SHOP_CATEGORY_OPTIONS, Shop } from '../types/shop';
import { colors } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';
import { typography } from '../theme/typography';

const CATEGORY_LABEL = Object.fromEntries(SHOP_CATEGORY_OPTIONS.map((option) => [option.value, option.label]));

interface ShopInfoScreenProps {
  shop: Shop;
  role: ShopRole;
  onBack: () => void;
  onUpdated: (shop: Shop) => void;
}

export default function ShopInfoScreen({ shop, role, onBack, onUpdated }: ShopInfoScreenProps) {
  const { editing, form, status, errorMessage, startEditing, cancelEditing, setField, submit } = useShopInfoStore();

  const handleSubmit = async () => {
    const updated = await submit(shop.id);
    if (updated) onUpdated(updated);
  };

  return (
    <View style={styles.flex}>
      <View style={styles.header}>
        <Pressable onPress={onBack} testID="shop-info-back" hitSlop={12}>
          <Text style={styles.backButtonText}>‹ 설정</Text>
        </Pressable>
        <Text style={styles.headerTitle}>샵 정보</Text>
      </View>

      {editing ? (
        <ScrollView style={styles.form} contentContainerStyle={styles.formContent}>
          <Text style={styles.label}>샵 이름 *</Text>
          <TextInput
            style={styles.input}
            value={form.name}
            onChangeText={(text) => setField('name', text)}
            testID="shop-info-name-input"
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
                  testID={`shop-info-category-chip-${option.value}`}
                >
                  <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{option.label}</Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.label}>전화번호</Text>
          <TextInput
            style={styles.input}
            value={form.phone}
            onChangeText={(text) => setField('phone', text)}
            keyboardType="phone-pad"
            testID="shop-info-phone-input"
          />

          <Text style={styles.label}>주소</Text>
          <TextInput
            style={styles.input}
            value={form.address}
            onChangeText={(text) => setField('address', text)}
            testID="shop-info-address-input"
          />

          <Text style={styles.label}>소개</Text>
          <TextInput
            style={[styles.input, styles.multilineInput]}
            value={form.description}
            onChangeText={(text) => setField('description', text)}
            multiline
            numberOfLines={3}
            testID="shop-info-description-input"
          />

          {errorMessage ? (
            <Text style={styles.errorText} testID="shop-info-form-error">
              {errorMessage}
            </Text>
          ) : null}

          <View style={styles.editActions}>
            <Pressable style={styles.secondaryButton} onPress={cancelEditing} testID="shop-info-cancel">
              <Text style={styles.secondaryButtonText}>취소</Text>
            </Pressable>
            <Pressable
              style={[styles.submitButton, status === 'submitting' && styles.submitButtonDisabled]}
              onPress={handleSubmit}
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
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={styles.viewContent}>
          <InfoRow label="샵 이름" value={shop.name} testID="shop-info-view-name" />
          <InfoRow label="업종" value={CATEGORY_LABEL[shop.category] ?? shop.category} testID="shop-info-view-category" />
          <InfoRow label="전화번호" value={shop.phone ?? '등록된 전화번호가 없습니다.'} testID="shop-info-view-phone" />
          <InfoRow label="주소" value={shop.address ?? '등록된 주소가 없습니다.'} testID="shop-info-view-address" />
          <InfoRow label="소개" value={shop.description ?? '등록된 소개가 없습니다.'} testID="shop-info-view-description" />

          {role === 'owner' ? (
            <Pressable style={styles.submitButton} onPress={() => startEditing(shop)} testID="shop-info-edit">
              <Text style={styles.submitButtonText}>수정</Text>
            </Pressable>
          ) : null}
        </ScrollView>
      )}
    </View>
  );
}

function InfoRow({ label, value, testID }: { label: string; value: string; testID: string }) {
  return (
    <View style={styles.infoRow} testID={testID}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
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
  viewContent: {
    paddingHorizontal: spacing.xxl - 4,
    paddingBottom: spacing.xxl,
    gap: spacing.lg,
  },
  infoRow: {
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingBottom: spacing.md,
    gap: 2,
  },
  infoLabel: {
    fontSize: typography.caption.fontSize + 1,
    color: colors.ink600,
  },
  infoValue: {
    fontSize: typography.body.fontSize,
    color: colors.ink900,
  },
  form: {
    flex: 1,
  },
  formContent: {
    padding: spacing.xxl - 4,
    gap: spacing.xs,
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
  editActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xl,
  },
  secondaryButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    paddingVertical: spacing.md + 2,
    alignItems: 'center',
    minHeight: 44,
    justifyContent: 'center',
  },
  secondaryButtonText: {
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
  submitButtonDisabled: {
    backgroundColor: colors.border,
  },
  submitButtonText: {
    color: colors.surface,
    fontSize: typography.label.fontSize + 1,
    fontWeight: typography.label.fontWeight,
  },
});
