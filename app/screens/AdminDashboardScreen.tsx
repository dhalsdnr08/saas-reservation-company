import { useEffect } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import StatusBadge from '../components/StatusBadge';
import { formatPriceWon } from '../lib/format';
import { useAdminDashboardStore } from '../store/useAdminDashboardStore';
import { STAFF_STATUS_OPTIONS } from '../types/staff';
import { DASHBOARD_PERIOD_PRESET_OPTIONS } from '../types/dashboard';
import { Shop } from '../types/shop';
import { colors, shadow } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';
import { typography } from '../theme/typography';

interface AdminDashboardScreenProps {
  shop: Shop;
  onBack: () => void;
}

function formatPercent(rate: number): string {
  return `${Math.round(rate * 100)}%`;
}

// 매출/예약 통계(백로그 13번, docs/prd/10-13-remaining-features.md 4절). App.tsx가 role==='owner'일
// 때만 이 화면으로 라우팅하고(수용 기준 1), 조회하는 payments/staff 테이블도 RLS로 오너 전용이라
// 직원 계정이 URL을 조작해도 데이터는 비어 보인다(PaymentHistoryScreen과 동일 원칙).
export default function AdminDashboardScreen({ shop, onBack }: AdminDashboardScreenProps) {
  const {
    periodPreset,
    startDateKey,
    endDateKey,
    customStartInput,
    customEndInput,
    customRangeError,
    status,
    errorMessage,
    metrics,
    staffBreakdown,
    fetchDashboard,
    setPeriodPreset,
    setCustomStartInput,
    setCustomEndInput,
    applyCustomRange,
  } = useAdminDashboardStore();

  useEffect(() => {
    fetchDashboard(shop.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shop.id]);

  const isEmptyPeriod = status === 'idle' && metrics.reservationCount === 0;

  return (
    <ScrollView style={styles.flex} contentContainerStyle={styles.content} testID="admin-dashboard-screen">
      <View style={styles.header}>
        <Pressable onPress={onBack} testID="admin-dashboard-back" hitSlop={12}>
          <Text style={styles.backButtonText}>‹ 설정</Text>
        </Pressable>
        <Text style={styles.headerTitle}>관리자 대시보드</Text>
        <Text style={styles.shopName}>{shop.name}</Text>
      </View>

      <View style={styles.periodChipRow}>
        {DASHBOARD_PERIOD_PRESET_OPTIONS.map((option) => {
          const selected = periodPreset === option.value;
          return (
            <Pressable
              key={option.value}
              onPress={() => setPeriodPreset(option.value)}
              style={[styles.periodChip, selected && styles.periodChipSelected]}
              testID={`admin-dashboard-period-${option.value}`}
            >
              <Text style={[styles.periodChipText, selected && styles.periodChipTextSelected]}>{option.label}</Text>
            </Pressable>
          );
        })}
      </View>

      {periodPreset === 'custom' ? (
        <View style={styles.customRangeBox}>
          <View style={styles.customRangeRow}>
            <TextInput
              style={styles.customRangeInput}
              value={customStartInput}
              onChangeText={setCustomStartInput}
              placeholder="2026-08-01"
              placeholderTextColor={colors.ink400}
              testID="admin-dashboard-custom-start"
            />
            <Text style={styles.customRangeDash}>–</Text>
            <TextInput
              style={styles.customRangeInput}
              value={customEndInput}
              onChangeText={setCustomEndInput}
              placeholder="2026-08-06"
              placeholderTextColor={colors.ink400}
              testID="admin-dashboard-custom-end"
            />
          </View>
          <Pressable style={styles.applyButton} onPress={applyCustomRange} testID="admin-dashboard-custom-apply">
            <Text style={styles.applyButtonText}>적용</Text>
          </Pressable>
          {customRangeError ? (
            <Text style={styles.customRangeError} testID="admin-dashboard-custom-error">
              {customRangeError}
            </Text>
          ) : null}
        </View>
      ) : null}

      <Text style={styles.periodRangeLabel}>
        {startDateKey} ~ {endDateKey}
      </Text>

      {status === 'loading' ? (
        <ActivityIndicator style={styles.loading} testID="admin-dashboard-loading" />
      ) : status === 'error' ? (
        <View style={styles.errorBox} testID="admin-dashboard-error">
          <Text style={styles.errorText}>{errorMessage}</Text>
          <Pressable style={styles.retryButton} onPress={() => fetchDashboard(shop.id)} testID="admin-dashboard-retry">
            <Text style={styles.retryButtonText}>다시 시도</Text>
          </Pressable>
        </View>
      ) : (
        <>
          {isEmptyPeriod ? (
            <View style={styles.emptyState} testID="admin-dashboard-empty">
              <Text style={styles.emptyTitle}>이 기간에는 아직 데이터가 없어요</Text>
              <Text style={styles.emptySubtitle}>
                선택한 기간에 예약이 없으면 매출·취소율·재방문 지표도 계산할 데이터가 없어요. 기간을 넓혀보거나
                예약이 쌓인 뒤 다시 확인해주세요.
              </Text>
            </View>
          ) : null}

          <View style={styles.metricsGrid}>
            <MetricCard label="예약 건수" value={`${metrics.reservationCount}건`} testID="admin-dashboard-metric-reservations" />
            <MetricCard label="매출" value={formatPriceWon(metrics.revenueAmount)} testID="admin-dashboard-metric-revenue" />
            <MetricCard
              label="취소율"
              value={formatPercent(metrics.cancellationRate)}
              hint={`${metrics.cancelledCount}건 취소`}
              testID="admin-dashboard-metric-cancellation-rate"
            />
            <MetricCard
              label="재방문 고객 비율"
              value={formatPercent(metrics.returningCustomerRate)}
              hint={`방문 고객 ${metrics.customerCount}명 중 ${metrics.returningCustomerCount}명`}
              testID="admin-dashboard-metric-returning-rate"
            />
          </View>
          <Text style={styles.metricDefinitionText}>
            매출은 이 기간에 결제가 완료된 금액의 합계예요. 재방문 고객은 취소를 제외하고 2회 이상 방문한 이력이
            있는 고객이에요.
          </Text>

          <View style={styles.staffSection}>
            <Text style={styles.sectionTitle}>직원별 예약 현황</Text>
            {staffBreakdown.length === 0 ? (
              <Text style={styles.staffEmptyText} testID="admin-dashboard-staff-empty">
                등록된 직원이 없어요.
              </Text>
            ) : (
              staffBreakdown.map((entry) => (
                <View
                  key={entry.staffId ?? 'unassigned'}
                  style={styles.staffRow}
                  testID={`admin-dashboard-staff-row-${entry.staffId ?? 'unassigned'}`}
                >
                  <View style={styles.staffRowTextWrap}>
                    <Text style={styles.staffRowName}>{entry.staffName}</Text>
                    {entry.staffStatus ? (
                      <StatusBadge status={entry.staffStatus} label={STAFF_STATUS_LABEL[entry.staffStatus]} />
                    ) : null}
                  </View>
                  <View style={styles.staffRowCounts}>
                    <Text style={styles.staffRowCount}>{entry.reservationCount}건</Text>
                    {entry.cancelledCount > 0 ? (
                      <Text style={styles.staffRowCancelled}>취소 {entry.cancelledCount}건</Text>
                    ) : null}
                  </View>
                </View>
              ))
            )}
          </View>
        </>
      )}
    </ScrollView>
  );
}

const STAFF_STATUS_LABEL = Object.fromEntries(STAFF_STATUS_OPTIONS.map((option) => [option.value, option.label])) as Record<
  string,
  string
>;

interface MetricCardProps {
  label: string;
  value: string;
  hint?: string;
  testID: string;
}

function MetricCard({ label, value, hint, testID }: MetricCardProps) {
  return (
    <View style={styles.metricCard} testID={testID}>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={styles.metricValue}>{value}</Text>
      {hint ? <Text style={styles.metricHint}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    paddingHorizontal: spacing.xxl - 4,
    paddingTop: 64,
    paddingBottom: spacing.xxl,
    gap: spacing.md,
  },
  header: {
    gap: spacing.xs,
    marginBottom: spacing.xs,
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
  periodChipRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  periodChip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.lg - 2,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
  },
  periodChipSelected: {
    backgroundColor: colors.ink900,
    borderColor: colors.ink900,
  },
  periodChipText: {
    fontSize: typography.caption.fontSize + 1,
    color: colors.ink600,
  },
  periodChipTextSelected: {
    color: colors.surface,
    fontWeight: '600',
  },
  customRangeBox: {
    gap: spacing.sm,
  },
  customRangeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  customRangeInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    fontSize: typography.body.fontSize,
    color: colors.ink900,
    backgroundColor: colors.surface,
    minHeight: 44,
  },
  customRangeDash: {
    color: colors.ink400,
  },
  applyButton: {
    alignSelf: 'flex-start',
    borderRadius: radius.pill,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    backgroundColor: colors.ink900,
    minHeight: 44,
    justifyContent: 'center',
  },
  applyButtonText: {
    color: colors.surface,
    fontSize: typography.caption.fontSize + 1,
    fontWeight: '600',
  },
  customRangeError: {
    color: colors.danger,
    fontSize: typography.caption.fontSize,
  },
  periodRangeLabel: {
    fontSize: typography.caption.fontSize,
    color: colors.ink400,
  },
  loading: {
    marginTop: spacing.xl,
  },
  errorBox: {
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  errorText: {
    color: colors.danger,
    fontSize: typography.caption.fontSize + 1,
  },
  retryButton: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: colors.ink900,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    minHeight: 44,
    justifyContent: 'center',
  },
  retryButtonText: {
    fontSize: typography.caption.fontSize + 1,
    fontWeight: '600',
    color: colors.ink900,
  },
  emptyState: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.xs,
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  emptyTitle: {
    fontSize: typography.label.fontSize,
    fontWeight: typography.label.fontWeight,
    color: colors.ink900,
  },
  emptySubtitle: {
    fontSize: typography.caption.fontSize + 1,
    color: colors.ink600,
  },
  metricsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.md,
  },
  metricCard: {
    flexBasis: '47%',
    flexGrow: 1,
    backgroundColor: colors.neutralSurface,
    borderRadius: radius.lg,
    padding: spacing.lg - 2,
    gap: 2,
  },
  metricLabel: {
    fontSize: typography.caption.fontSize,
    color: colors.ink600,
  },
  metricValue: {
    fontSize: typography.title.fontSize,
    fontWeight: '700',
    color: colors.ink900,
  },
  metricHint: {
    fontSize: typography.micro.fontSize,
    color: colors.ink400,
  },
  metricDefinitionText: {
    fontSize: typography.micro.fontSize,
    color: colors.ink400,
  },
  staffSection: {
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  sectionTitle: {
    fontSize: typography.label.fontSize,
    fontWeight: typography.label.fontWeight,
    color: colors.ink900,
  },
  staffEmptyText: {
    fontSize: typography.caption.fontSize + 1,
    color: colors.ink600,
  },
  staffRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  staffRowTextWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  staffRowName: {
    fontSize: typography.body.fontSize,
    color: colors.ink900,
  },
  staffRowCounts: {
    alignItems: 'flex-end',
    gap: 2,
  },
  staffRowCount: {
    fontSize: typography.body.fontSize,
    fontWeight: '600',
    color: colors.ink900,
  },
  staffRowCancelled: {
    fontSize: typography.micro.fontSize,
    color: colors.ink400,
  },
});
