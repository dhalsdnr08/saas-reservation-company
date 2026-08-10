import { useEffect } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';
import UpcomingReservationRow from '../components/UpcomingReservationRow';
import WeeklySummaryCard from '../components/WeeklySummaryCard';
import { SettingsDashboardIcon } from '../components/icons';
import { formatDateTimeShort } from '../lib/date';
import { NOTIFICATION_EVENT_TONE } from '../lib/notificationMessage';
import { useHomeDashboardStore } from '../store/useHomeDashboardStore';
import { useNotificationInboxStore } from '../store/useNotificationInboxStore';
import { ShopRole } from '../store/useCurrentShopStore';
import { Shop } from '../types/shop';
import { colors, shadow } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';
import { typography } from '../theme/typography';

const RECENT_NOTIFICATIONS_LIMIT = 3;

interface HomeDashboardScreenProps {
  shop: Shop;
  role: ShopRole;
  onGoToCalendar: () => void;
  onGoToCalendarNewReservation: () => void;
  onGoToServices: () => void;
  onInviteStaff: () => void;
  onGoToNotifications: () => void;
  onGoToAdminDashboard: () => void;
}

export default function HomeDashboardScreen({
  shop,
  role,
  onGoToCalendar,
  onGoToCalendarNewReservation,
  onGoToServices,
  onInviteStaff,
  onGoToNotifications,
  onGoToAdminDashboard,
}: HomeDashboardScreenProps) {
  const { status, summary, staffOptions, allStaffNameById, fetchSummary, fetchStaffOptions } = useHomeDashboardStore();
  const notificationItems = useNotificationInboxStore((state) => state.items);

  useEffect(() => {
    fetchSummary(shop.id);
    fetchStaffOptions(shop.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shop.id]);

  const recentNotifications = notificationItems.slice(0, RECENT_NOTIFICATIONS_LIMIT);

  return (
    <ScrollView style={styles.flex} contentContainerStyle={styles.content} testID="home-dashboard-screen">
      <View style={styles.header}>
        <Text style={styles.shopName}>{shop.name}</Text>
        <Text style={styles.greeting}>오늘도 좋은 하루예요</Text>
      </View>

      {status === 'loading' ? (
        <ActivityIndicator style={styles.loading} testID="home-dashboard-loading" />
      ) : (
        <>
          <Pressable style={styles.todayCard} onPress={onGoToCalendar} testID="home-today-summary-card">
            {summary.todayTotal === 0 ? (
              <EmptyState
                icon="calendar"
                title="오늘은 예약이 없어요"
                subtitle="새 예약을 등록하고 하루를 시작해보세요"
                size="lg"
                ctaLabel="+ 예약 등록"
                onCtaPress={onGoToCalendarNewReservation}
                testID="home-today-empty"
              />
            ) : (
              <View style={styles.todayRow}>
                <Text style={styles.todayCount} testID="home-today-count">
                  {summary.todayTotal}
                </Text>
                <View style={styles.todayBadges}>
                  <View style={styles.todayBadgeItem}>
                    <StatusBadge status="pending" label={`대기 ${summary.todayPending}`} />
                  </View>
                  <View style={styles.todayBadgeItem}>
                    <StatusBadge status="confirmed" label={`확정 ${summary.todayConfirmed}`} />
                  </View>
                  <View style={styles.todayBadgeItem}>
                    <StatusBadge status="cancelled" label={`취소 ${summary.todayCancelled}`} />
                  </View>
                </View>
              </View>
            )}
          </Pressable>

          {summary.upcomingReservations.length > 0 ? (
            <View style={styles.upcomingSection}>
              <Text style={styles.sectionTitle}>다음 예약</Text>
              {summary.upcomingReservations.map((reservation) => (
                <UpcomingReservationRow
                  key={reservation.id}
                  reservation={reservation}
                  staffOptions={staffOptions}
                  allStaffNameById={allStaffNameById}
                  onPress={onGoToCalendar}
                  testID={`home-upcoming-${reservation.id}`}
                />
              ))}
            </View>
          ) : null}

          <WeeklySummaryCard
            total={summary.weekReservationCount}
            dailyCounts={summary.weekDailyCounts}
            todayIndex={summary.todayWeekdayIndex}
            newCustomers={summary.newCustomersThisWeek}
            pendingCount={summary.pendingCount}
            testID="home-weekly-summary"
          />
        </>
      )}

      <View style={styles.actionsRow}>
        <Pressable style={styles.actionButton} onPress={onGoToCalendarNewReservation} testID="home-action-new-reservation">
          <Text style={styles.actionButtonText}>+ 새 예약</Text>
        </Pressable>
        {role === 'owner' ? (
          <Pressable style={styles.actionButton} onPress={onGoToAdminDashboard} testID="home-action-admin-dashboard">
            <View style={styles.actionButtonContent}>
              <SettingsDashboardIcon color={colors.ink900} size={16} />
              <Text style={styles.actionButtonText}>매출 확인</Text>
            </View>
          </Pressable>
        ) : null}
        {role === 'owner' ? (
          <Pressable style={styles.actionButton} onPress={onGoToServices} testID="home-action-add-service">
            <Text style={styles.actionButtonText}>+ 서비스 등록</Text>
          </Pressable>
        ) : null}
        {role === 'owner' ? (
          <Pressable style={styles.actionButton} onPress={onInviteStaff} testID="home-action-invite-staff">
            <Text style={styles.actionButtonText}>직원 초대</Text>
          </Pressable>
        ) : null}
      </View>

      {recentNotifications.length > 0 ? (
        <View style={styles.notificationsSection}>
          <Text style={styles.sectionTitle}>최근 알림</Text>
          {recentNotifications.map((item) => (
            <View key={item.id} style={styles.notificationRow} testID={`home-notification-${item.id}`}>
              <StatusBadge status={NOTIFICATION_EVENT_TONE[item.eventType]} label={formatDateTimeShort(item.createdAt)} />
              <Text style={styles.notificationMessage}>{item.message}</Text>
            </View>
          ))}
          <Pressable onPress={onGoToNotifications} testID="home-notifications-see-all">
            <Text style={styles.seeAllText}>모두 보기 ›</Text>
          </Pressable>
        </View>
      ) : null}
    </ScrollView>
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
    gap: 2,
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
  todayCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.sm,
    ...shadow.card,
  },
  todayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  todayCount: {
    fontSize: typography.display.fontSize + 10,
    fontWeight: '700',
    color: colors.ink900,
  },
  todayBadges: {
    gap: spacing.xs,
    alignItems: 'flex-end',
  },
  todayBadgeItem: {
    flexDirection: 'row',
  },
  upcomingSection: {
    gap: spacing.sm,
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
  actionButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  notificationsSection: {
    gap: spacing.sm,
  },
  sectionTitle: {
    fontSize: typography.label.fontSize,
    fontWeight: typography.label.fontWeight,
    color: colors.ink900,
  },
  notificationRow: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    gap: spacing.xs,
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  notificationMessage: {
    fontSize: typography.caption.fontSize + 1,
    color: colors.ink900,
  },
  seeAllText: {
    fontSize: typography.caption.fontSize + 1,
    color: colors.ink600,
    fontWeight: '600',
  },
});
