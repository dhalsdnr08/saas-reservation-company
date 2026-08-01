import { useEffect } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import StatusBadge from '../components/StatusBadge';
import { formatDateTimeShort } from '../lib/date';
import { NOTIFICATION_EVENT_LABEL, NOTIFICATION_EVENT_TONE } from '../lib/notificationMessage';
import { useHomeDashboardStore } from '../store/useHomeDashboardStore';
import { useNotificationInboxStore } from '../store/useNotificationInboxStore';
import { ShopRole } from '../store/useCurrentShopStore';
import { Shop } from '../types/shop';
import { colors } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';
import { typography } from '../theme/typography';

const RECENT_NOTIFICATIONS_LIMIT = 3;

interface HomeDashboardScreenProps {
  shop: Shop;
  role: ShopRole;
  onOpenCalendarToday: () => void;
  onOpenNewReservation: () => void;
  onOpenServices: () => void;
  onOpenStaffInvite: () => void;
  onOpenNotifications: () => void;
}

export default function HomeDashboardScreen({
  shop,
  role,
  onOpenCalendarToday,
  onOpenNewReservation,
  onOpenServices,
  onOpenStaffInvite,
  onOpenNotifications,
}: HomeDashboardScreenProps) {
  const { status, errorMessage, summary, fetchSummary } = useHomeDashboardStore();
  // 슬라이스는 선택자 안이 아니라 렌더 본문에서 한다 — 선택자가 매번 새 배열을 반환하면
  // zustand의 참조 동등성 체크가 항상 "변경됨"으로 판단해 무한 리렌더 루프에 빠진다.
  const notificationItems = useNotificationInboxStore((state) => state.items);
  const recentNotifications = notificationItems.slice(0, RECENT_NOTIFICATIONS_LIMIT);

  useEffect(() => {
    fetchSummary(shop.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shop.id]);

  return (
    <ScrollView style={styles.flex} contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.shopName}>{shop.name}</Text>
        <Text style={styles.greeting}>오늘도 좋은 하루예요</Text>
      </View>

      {status === 'loading' ? (
        <ActivityIndicator style={styles.loading} testID="home-dashboard-loading" />
      ) : status === 'error' ? (
        <Text style={styles.errorText} testID="home-dashboard-error">
          {errorMessage}
        </Text>
      ) : (
        <>
          <Pressable style={styles.summaryCard} onPress={onOpenCalendarToday} testID="home-today-summary-card">
            {summary.todayTotal === 0 ? (
              <>
                <Text style={styles.summaryEmptyText}>오늘은 예약이 없어요</Text>
                <Pressable
                  style={styles.inlineButton}
                  onPress={onOpenNewReservation}
                  testID="home-empty-add-reservation"
                >
                  <Text style={styles.inlineButtonText}>+ 예약 등록</Text>
                </Pressable>
              </>
            ) : (
              <View style={styles.summaryRow}>
                <Text style={styles.summaryNumber} testID="home-today-total">
                  {summary.todayTotal}
                </Text>
                <View style={styles.summaryBadges}>
                  <StatusBadge status="pending" label={`대기 ${summary.todayByStatus.pending}`} />
                  <StatusBadge status="confirmed" label={`확정 ${summary.todayByStatus.confirmed}`} />
                  <StatusBadge status="cancelled" label={`취소 ${summary.todayByStatus.cancelled}`} />
                </View>
              </View>
            )}
            <Text style={styles.summaryCaption}>오늘 예약</Text>
          </Pressable>

          <View style={styles.statsRow}>
            <StatCard label="이번 주 예약" value={summary.weekReservationCount} testID="home-stat-week-reservations" />
            <StatCard label="이번 주 신규 고객" value={summary.weekNewCustomerCount} testID="home-stat-new-customers" />
            <StatCard label="미확정(대기)" value={summary.weekPendingCount} testID="home-stat-pending" />
          </View>
        </>
      )}

      <View style={styles.actionsRow}>
        <Pressable style={styles.actionButton} onPress={onOpenNewReservation} testID="home-action-new-reservation">
          <Text style={styles.actionButtonText}>+ 새 예약</Text>
        </Pressable>
        {role === 'owner' ? (
          <Pressable style={styles.actionButton} onPress={onOpenServices} testID="home-action-new-service">
            <Text style={styles.actionButtonText}>+ 서비스 등록</Text>
          </Pressable>
        ) : null}
        {role === 'owner' ? (
          <Pressable style={styles.actionButton} onPress={onOpenStaffInvite} testID="home-action-invite-staff">
            <Text style={styles.actionButtonText}>직원 초대</Text>
          </Pressable>
        ) : null}
      </View>

      {recentNotifications.length > 0 ? (
        <View style={styles.notificationsSection}>
          <View style={styles.notificationsHeader}>
            <Text style={styles.sectionTitle}>최근 알림</Text>
            <Pressable onPress={onOpenNotifications} hitSlop={12} testID="home-notifications-see-all">
              <Text style={styles.seeAllText}>모두 보기 ›</Text>
            </Pressable>
          </View>
          {recentNotifications.map((item) => (
            <View key={item.id} style={styles.notificationRow} testID={`home-notification-${item.id}`}>
              <View style={styles.notificationRowHeader}>
                <StatusBadge status={NOTIFICATION_EVENT_TONE[item.eventType]} label={NOTIFICATION_EVENT_LABEL[item.eventType]} />
                <Text style={styles.notificationTime}>{formatDateTimeShort(item.createdAt)}</Text>
              </View>
              <Text style={styles.notificationMessage}>{item.message}</Text>
            </View>
          ))}
        </View>
      ) : null}
    </ScrollView>
  );
}

interface StatCardProps {
  label: string;
  value: number;
  testID: string;
}

function StatCard({ label, value, testID }: StatCardProps) {
  return (
    <View style={styles.statCard} testID={testID}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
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
    gap: spacing.lg,
  },
  header: {
    gap: spacing.xs,
  },
  shopName: {
    fontSize: typography.body.fontSize,
    color: colors.ink600,
  },
  greeting: {
    fontSize: typography.display.fontSize,
    fontWeight: typography.display.fontWeight,
    letterSpacing: typography.display.letterSpacing,
    color: colors.ink900,
  },
  loading: {
    marginTop: spacing.xl,
  },
  errorText: {
    color: colors.danger,
    fontSize: typography.caption.fontSize + 1,
  },
  summaryCard: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    padding: spacing.xl,
    gap: spacing.xs,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  summaryNumber: {
    fontSize: typography.display.fontSize + 9,
    fontWeight: typography.display.fontWeight,
    color: colors.ink900,
  },
  summaryBadges: {
    gap: spacing.xs,
  },
  summaryCaption: {
    fontSize: typography.caption.fontSize + 1,
    color: colors.ink600,
  },
  summaryEmptyText: {
    fontSize: typography.body.fontSize,
    color: colors.ink600,
  },
  inlineButton: {
    alignSelf: 'flex-start',
    marginTop: spacing.xs,
    borderRadius: radius.pill,
    backgroundColor: colors.ink900,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    minHeight: 44,
    justifyContent: 'center',
  },
  inlineButtonText: {
    color: colors.surface,
    fontSize: typography.caption.fontSize + 1,
    fontWeight: '600',
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  statCard: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.sm,
    alignItems: 'center',
    gap: 2,
  },
  statValue: {
    fontSize: typography.title.fontSize,
    fontWeight: typography.title.fontWeight,
    color: colors.ink900,
  },
  statLabel: {
    fontSize: typography.caption.fontSize,
    color: colors.ink600,
    textAlign: 'center',
  },
  actionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  actionButton: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    minHeight: 44,
    justifyContent: 'center',
  },
  actionButtonText: {
    fontSize: typography.caption.fontSize + 1,
    fontWeight: '600',
    color: colors.ink900,
  },
  notificationsSection: {
    gap: spacing.sm,
  },
  notificationsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: typography.label.fontSize,
    fontWeight: typography.label.fontWeight,
    color: colors.ink900,
  },
  seeAllText: {
    fontSize: typography.caption.fontSize + 1,
    color: colors.ink600,
  },
  notificationRow: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.lg - 2,
    gap: spacing.xs,
    backgroundColor: colors.surface,
  },
  notificationRowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  notificationTime: {
    fontSize: typography.caption.fontSize,
    color: colors.ink400,
  },
  notificationMessage: {
    fontSize: typography.body.fontSize,
    color: colors.ink900,
  },
});
