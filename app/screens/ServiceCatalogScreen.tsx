import { useEffect } from 'react';
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import EmptyState from '../components/EmptyState';
import { formatPriceWon } from '../lib/format';
import { useServiceCatalogStore } from '../store/useServiceCatalogStore';
import { Service, SERVICE_DURATION_PRESETS } from '../types/service';
import { Shop } from '../types/shop';
import { colors, shadow } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';
import { typography } from '../theme/typography';

interface ServiceCatalogScreenProps {
  shop: Shop;
  onBack: () => void;
}

export default function ServiceCatalogScreen({ shop, onBack }: ServiceCatalogScreenProps) {
  const {
    services,
    listStatus,
    listErrorMessage,
    formVisible,
    form,
    formStatus,
    formErrorMessage,
    actionPendingId,
    fetchServices,
    toggleForm,
    setFormField,
    addService,
    setActive,
  } = useServiceCatalogStore();

  useEffect(() => {
    fetchServices(shop.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shop.id]);

  return (
    <View style={styles.flex}>
      <View style={styles.header}>
        <Pressable onPress={onBack} testID="service-catalog-back" hitSlop={12}>
          <Text style={styles.backButtonText}>‹ 설정</Text>
        </Pressable>
        <Text style={styles.headerTitle}>서비스 관리</Text>
        <Text style={styles.shopName}>{shop.name}</Text>
      </View>

      {listStatus === 'loading' ? (
        <ActivityIndicator style={styles.listLoading} />
      ) : listStatus === 'error' ? (
        <Text style={styles.errorText} testID="service-list-error">
          {listErrorMessage}
        </Text>
      ) : services.length === 0 ? (
        <EmptyState
          icon="service"
          title="아직 등록된 서비스가 없습니다"
          subtitle="예약을 받으려면 서비스를 먼저 등록해주세요"
          testID="service-list-empty"
          style={styles.emptyState}
        />
      ) : (
        <FlatList
          testID="service-list"
          data={services}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <ServiceRow
              service={item}
              isPending={actionPendingId === item.id}
              onToggleActive={() => setActive(shop.id, item.id, !item.active)}
            />
          )}
        />
      )}

      <Pressable style={styles.addButton} onPress={toggleForm} testID="toggle-add-service">
        <Text style={styles.addButtonText}>{formVisible ? '닫기' : '+ 서비스 등록'}</Text>
      </Pressable>

      {formVisible ? (
        <ScrollView style={styles.form} contentContainerStyle={styles.formContent}>
          <Text style={styles.label}>서비스명 *</Text>
          <TextInput
            style={styles.input}
            placeholder="예) 커트 1회"
            value={form.name}
            onChangeText={(text) => setFormField('name', text)}
            testID="service-name-input"
          />

          <Text style={styles.label}>가격 (원) *</Text>
          <TextInput
            style={styles.input}
            placeholder="예) 30000"
            value={form.price}
            onChangeText={(text) => setFormField('price', text.replace(/[^0-9]/g, ''))}
            keyboardType="number-pad"
            testID="service-price-input"
          />

          <Text style={styles.label}>소요 시간 *</Text>
          <View style={styles.chipRow}>
            {SERVICE_DURATION_PRESETS.map((minutes) => {
              const selected = form.durationMinutes === minutes;
              return (
                <Pressable
                  key={minutes}
                  onPress={() => setFormField('durationMinutes', minutes)}
                  style={[styles.chip, selected && styles.chipSelected]}
                  testID={`service-duration-chip-${minutes}`}
                >
                  <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                    {minutes >= 60 ? `${minutes / 60}시간${minutes % 60 ? ` ${minutes % 60}분` : ''}` : `${minutes}분`}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {formErrorMessage ? (
            <Text style={styles.errorText} testID="service-form-error">
              {formErrorMessage}
            </Text>
          ) : null}

          <Pressable
            style={[styles.submitButton, formStatus === 'submitting' && styles.submitButtonDisabled]}
            onPress={() => addService(shop.id)}
            disabled={formStatus === 'submitting'}
            testID="submit-service"
          >
            {formStatus === 'submitting' ? (
              <ActivityIndicator color={colors.surface} />
            ) : (
              <Text style={styles.submitButtonText}>등록</Text>
            )}
          </Pressable>
        </ScrollView>
      ) : null}
    </View>
  );
}

interface ServiceRowProps {
  service: Service;
  isPending: boolean;
  onToggleActive: () => void;
}

function ServiceRow({ service, isPending, onToggleActive }: ServiceRowProps) {
  return (
    <View style={styles.row} testID={`service-row-${service.id}`}>
      <View style={styles.rowHeader}>
        <Text style={styles.rowName}>{service.name}</Text>
        <View
          style={[styles.statusBadge, service.active ? styles.statusBadgeActive : styles.statusBadgeInactive]}
          testID={`service-status-${service.id}`}
        >
          <Text
            style={[styles.statusBadgeText, service.active ? styles.statusBadgeTextActive : styles.statusBadgeTextInactive]}
          >
            {service.active ? '노출중' : '숨김'}
          </Text>
        </View>
      </View>
      <Text style={styles.rowMeta}>
        {formatPriceWon(service.price)} · {service.duration_minutes}분
      </Text>

      <View style={styles.rowActions}>
        <Pressable
          style={styles.rowActionButton}
          onPress={onToggleActive}
          disabled={isPending}
          testID={`toggle-service-active-${service.id}`}
        >
          {isPending ? (
            <ActivityIndicator size="small" />
          ) : (
            <Text style={styles.rowActionText}>{service.active ? '숨기기' : '다시 노출'}</Text>
          )}
        </Pressable>
      </View>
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
  emptyState: {
    marginTop: spacing.xxl + 4,
    paddingHorizontal: spacing.xxl,
  },
  listContent: {
    paddingHorizontal: spacing.xxl - 4,
    paddingBottom: spacing.lg,
    gap: spacing.md,
  },
  row: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.lg - 2,
    marginBottom: spacing.md,
    gap: spacing.xs,
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  rowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowName: {
    fontSize: typography.body.fontSize,
    fontWeight: '700',
    color: colors.ink900,
  },
  rowMeta: {
    fontSize: typography.caption.fontSize + 1,
    color: colors.ink600,
  },
  statusBadge: {
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  statusBadgeActive: {
    backgroundColor: colors.successTint,
  },
  statusBadgeInactive: {
    backgroundColor: colors.neutralSurface,
  },
  statusBadgeText: {
    fontSize: typography.caption.fontSize,
    fontWeight: '600',
  },
  statusBadgeTextActive: {
    color: colors.success,
  },
  statusBadgeTextInactive: {
    color: colors.ink400,
  },
  rowActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm + 2,
  },
  rowActionButton: {
    borderWidth: 1,
    borderColor: colors.ink400,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg - 2,
    paddingVertical: spacing.sm - 2,
    minHeight: 44,
    justifyContent: 'center',
  },
  rowActionText: {
    fontSize: typography.caption.fontSize + 1,
    fontWeight: '600',
    color: colors.ink400,
  },
  addButton: {
    marginHorizontal: spacing.xxl - 4,
    marginBottom: spacing.md,
    backgroundColor: colors.ink900,
    borderRadius: radius.lg,
    paddingVertical: spacing.md + 2,
    alignItems: 'center',
    minHeight: 44,
    justifyContent: 'center',
  },
  addButtonText: {
    color: colors.surface,
    fontSize: typography.label.fontSize + 1,
    fontWeight: typography.label.fontWeight,
  },
  form: {
    maxHeight: 420,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  formContent: {
    padding: spacing.xxl - 4,
    gap: spacing.xs,
    backgroundColor: colors.bg,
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
    marginHorizontal: spacing.xxl - 4,
  },
  submitButton: {
    marginTop: spacing.xl,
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
