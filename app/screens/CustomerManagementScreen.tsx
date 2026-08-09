import { useEffect, useMemo } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';
import { formatDateTimeShort } from '../lib/date';
import { useCustomerManagementStore } from '../store/useCustomerManagementStore';
import { CustomerSummary } from '../types/customer';
import { ReservationStatus } from '../types/reservation';
import { Shop } from '../types/shop';
import { colors, shadow } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';
import { typography } from '../theme/typography';

const STATUS_LABEL: Record<ReservationStatus, string> = {
  pending: '대기',
  confirmed: '확정',
  cancelled: '취소',
};

interface CustomerManagementScreenProps {
  shop: Shop;
}

export default function CustomerManagementScreen({ shop }: CustomerManagementScreenProps) {
  const { customers, listStatus, listErrorMessage, searchQuery, selectedKey, fetchCustomers, setSearchQuery, selectCustomer } =
    useCustomerManagementStore();

  useEffect(() => {
    fetchCustomers(shop.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shop.id]);

  const filteredCustomers = useMemo(() => {
    const query = searchQuery.trim();
    if (!query) return customers;
    return customers.filter((customer) => customer.name.includes(query) || (customer.phone ?? '').includes(query));
  }, [customers, searchQuery]);

  const selectedCustomer = customers.find((customer) => customer.key === selectedKey) ?? null;

  if (selectedCustomer) {
    return <CustomerDetail customer={selectedCustomer} onBack={() => selectCustomer(null)} />;
  }

  return (
    <View style={styles.flex}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>고객 관리</Text>
        <Text style={styles.shopName}>{shop.name}</Text>
      </View>

      <View style={styles.searchWrap}>
        <TextInput
          style={styles.searchInput}
          placeholder="이름 또는 전화번호로 검색"
          value={searchQuery}
          onChangeText={setSearchQuery}
          testID="customer-search-input"
        />
      </View>

      {listStatus === 'loading' ? (
        <ActivityIndicator style={styles.listLoading} />
      ) : listStatus === 'error' ? (
        <Text style={styles.errorText} testID="customer-list-error">
          {listErrorMessage}
        </Text>
      ) : filteredCustomers.length === 0 ? (
        customers.length === 0 ? (
          <EmptyState
            icon="customer"
            title="아직 예약 이력이 있는 고객이 없습니다"
            size="lg"
            testID="customer-list-empty"
            style={styles.emptyState}
          />
        ) : (
          <Text style={styles.emptyText} testID="customer-list-empty">
            검색 결과가 없습니다.
          </Text>
        )
      ) : (
        <FlatList
          testID="customer-list"
          data={filteredCustomers}
          keyExtractor={(item) => item.key}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => <CustomerRow customer={item} onPress={() => selectCustomer(item.key)} />}
        />
      )}
    </View>
  );
}

interface CustomerRowProps {
  customer: CustomerSummary;
  onPress: () => void;
}

function CustomerRow({ customer, onPress }: CustomerRowProps) {
  return (
    <Pressable style={styles.row} onPress={onPress} testID={`customer-row-${customer.key}`}>
      <View style={styles.rowHeader}>
        <Text style={styles.rowName}>{customer.name}</Text>
        {customer.isReturning ? (
          <View style={styles.returningBadge} testID={`customer-returning-${customer.key}`}>
            <Text style={styles.returningBadgeText}>재방문</Text>
          </View>
        ) : null}
      </View>
      {customer.phone ? <Text style={styles.rowMeta}>{customer.phone}</Text> : null}
      <Text style={styles.rowMeta}>
        최근 방문 {formatDateTimeShort(customer.lastVisitAt)} · {customer.lastServiceName} · 총 {customer.visitCount}회
      </Text>
    </Pressable>
  );
}

interface CustomerDetailProps {
  customer: CustomerSummary;
  onBack: () => void;
}

function CustomerDetail({ customer, onBack }: CustomerDetailProps) {
  return (
    <View style={styles.flex}>
      <View style={styles.header}>
        <Pressable onPress={onBack} testID="customer-detail-back" hitSlop={12}>
          <Text style={styles.backButtonText}>‹ 고객 목록</Text>
        </Pressable>
        <View style={styles.detailTitleRow}>
          <Text style={styles.headerTitle}>{customer.name}</Text>
          {customer.isReturning ? (
            <View style={styles.returningBadge} testID="customer-detail-returning">
              <Text style={styles.returningBadgeText}>재방문</Text>
            </View>
          ) : null}
        </View>
        {customer.phone ? <Text style={styles.shopName}>{customer.phone}</Text> : null}
        <Text style={styles.shopName}>총 {customer.visitCount}회 예약 (취소 제외 {customer.completedVisitCount}회)</Text>
      </View>

      <FlatList
        testID="customer-visit-list"
        data={customer.visits}
        keyExtractor={(item) => item.reservationId}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <View style={styles.row} testID={`customer-visit-${item.reservationId}`}>
            <View style={styles.rowHeader}>
              <Text style={styles.rowMeta}>{formatDateTimeShort(item.startAt)}</Text>
              <StatusBadge status={item.status} label={STATUS_LABEL[item.status]} />
            </View>
            <Text style={styles.rowName}>{item.serviceName}</Text>
          </View>
        )}
      />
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
  detailTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  shopName: {
    fontSize: typography.body.fontSize,
    color: colors.ink600,
  },
  searchWrap: {
    paddingHorizontal: spacing.xxl - 4,
    paddingBottom: spacing.md,
  },
  searchInput: {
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
  listLoading: {
    marginTop: spacing.xxl - 4,
  },
  emptyState: {
    marginTop: spacing.xxl + 4,
    paddingHorizontal: spacing.xxl,
  },
  emptyText: {
    textAlign: 'center',
    marginTop: spacing.xxl + 4,
    marginHorizontal: spacing.xxl - 4,
    color: colors.ink600,
    fontSize: typography.body.fontSize,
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
  returningBadge: {
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    backgroundColor: colors.successTint,
  },
  returningBadgeText: {
    fontSize: typography.caption.fontSize,
    fontWeight: '600',
    color: colors.success,
  },
  errorText: {
    color: colors.danger,
    fontSize: typography.caption.fontSize + 1,
    marginTop: spacing.lg,
    marginHorizontal: spacing.xxl - 4,
  },
});
