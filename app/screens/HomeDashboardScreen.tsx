import { useEffect } from 'react';
import Bell from 'lucide-react-native/icons/bell';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';
import TimelineReservationList from '../components/TimelineReservationList';
import WeekDayStrip from '../components/WeekDayStrip';
import WeeklySummaryCard from '../components/WeeklySummaryCard';
import { SettingsDashboardIcon } from '../components/icons';
import { formatDateTimeShort, formatDurationLabel, todayDateKey, weekdayShortLabel } from '../lib/date';
import { NOTIFICATION_EVENT_TONE } from '../lib/notificationMessage';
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
  onGoToCalendarDate: (dateKey: string) => void;
  onGoToCalendarNewReservation: () => void;
  onGoToServices: () => void;
  onInviteStaff: () => void;
  onGoToNotifications: () => void;
  onGoToAdminDashboard: () => void;
}

// 2026-08-26 전면 재작업 — "사장님 화면 (타임라인).dc.html" L-01c(홈 · 레퍼런스 반영) /
// L-01b(빈 상태) 반영. 기존 "오늘 요약 카드 + 다음 예약 3건 리스트" 히어로를 요일 스트립 +
// "다음 예약 N분 후" 배너 + 오늘 전체 세로 타임라인(TimelineReservationList 확장 재사용)으로
// 교체했다. 새 시안엔 없지만 기존에 있던 이번 주 요약 카드 / 오너 빠른 액션 / 최근 알림 섹션은
// 삭제하지 않고 새 히어로 아래에 그대로 유지한다 — 시안은 화면 일부 상태의 스냅샷일 뿐이고, 이
// 섹션들이 제공하던 탐색 경로(서비스 관리, 직원 초대, 매출 확인)를 대체할 곳이 새 시안에 없기
// 때문(대체 근거 없이 지우지 않는다). "+ 새 예약"만 새 히어로의 FAB와 중복돼 액션 행에서 뺐다.
export default function HomeDashboardScreen({
  shop,
  role,
  onGoToCalendarDate,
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

  const today = todayDateKey();
  const now = new Date();
  const remaining = summary.todayReservations.filter(
    (r) => r.status !== 'cancelled' && new Date(r.start_at) >= now,
  );
  const nextReservation = remaining[0] ?? null;
  const nextInMinutes = nextReservation ? Math.round((new Date(nextReservation.start_at).getTime() - now.getTime()) / 60000) : 0;

  return (
    <View style={styles.flex}>
      <ScrollView contentContainerStyle={styles.content} testID="home-dashboard-screen">
        <View style={styles.heroHeader}>
          <View style={styles.heroHeaderText}>
            <Text style={styles.dateLine}>
              {weekdayShortLabel(today)}요일 · {shop.name}
            </Text>
            {status !== 'loading' && summary.todayTotal > 0 ? (
              <View style={styles.countLine}>
                <Text style={styles.countLineText}>오늘 </Text>
                <Text style={styles.countLineAccent}>{summary.todayTotal}건</Text>
                <Text style={styles.countLineText}>의 예약이 있어요</Text>
              </View>
            ) : (
              <Text style={styles.countLineText}>오늘 예약</Text>
            )}
          </View>
          <Pressable style={styles.bellButton} onPress={onGoToNotifications} testID="home-notifications-bell">
            <Bell color={colors.accent} size={18} />
          </Pressable>
        </View>

        <WeekDayStrip selectedDateKey={today} onSelect={onGoToCalendarDate} testID="home-week-strip" />

        {status === 'loading' ? (
          <ActivityIndicator style={styles.loading} testID="home-dashboard-loading" />
        ) : summary.todayTotal === 0 ? (
          <EmptyState
            icon="calendar"
            title="오늘은 예약이 없어요"
            subtitle="전화 예약은 직접 등록해 두세요"
            size="lg"
            ctaLabel="예약 등록"
            onCtaPress={onGoToCalendarNewReservation}
            testID="home-today-empty"
            style={styles.emptyState}
          />
        ) : (
          <>
            {nextReservation ? (
              <Pressable
                style={styles.nextBanner}
                onPress={() => onGoToCalendarDate(today)}
                testID="home-next-banner"
              >
                <Text style={styles.nextBannerLeft}>
                  지금부터 <Text style={styles.nextBannerStrong}>{remaining.length}건</Text> 남았어요
                </Text>
                <Text style={styles.nextBannerRight}>다음 예약 {formatDurationLabel(Math.max(nextInMinutes, 0))} 후 →</Text>
              </Pressable>
            ) : null}

            <TimelineReservationList
              reservations={summary.todayReservations}
              staffOptions={staffOptions}
              allStaffNameById={allStaffNameById}
              actionPendingId={null}
              isToday
              readOnly
              onRowPress={() => onGoToCalendarDate(today)}
              testID="home-today-timeline"
            />
          </>
        )}

        <WeeklySummaryCard
          total={summary.weekReservationCount}
          dailyCounts={summary.weekDailyCounts}
          todayIndex={summary.todayWeekdayIndex}
          newCustomers={summary.newCustomersThisWeek}
          pendingCount={summary.pendingCount}
          testID="home-weekly-summary"
        />

        <View style={styles.actionsRow}>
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

      <Pressable style={styles.fab} onPress={onGoToCalendarNewReservation} testID="home-fab-new-reservation">
        <Text style={styles.fabPlus}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  content: {
    paddingHorizontal: spacing.lg,
    paddingTop: 64,
    paddingBottom: spacing.xxl + 56, // FAB(56px)에 가리지 않도록 하단 여유
    gap: spacing.lg,
  },
  heroHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  heroHeaderText: {
    gap: spacing.xs,
  },
  dateLine: {
    fontSize: typography.caption.fontSize,
    color: colors.ink400,
  },
  countLine: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  countLineText: {
    fontSize: typography.display.fontSize,
    fontWeight: typography.display.fontWeight,
    color: colors.ink900,
  },
  countLineAccent: {
    fontSize: typography.display.fontSize,
    fontWeight: typography.display.fontWeight,
    color: colors.accent,
  },
  bellButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loading: {
    marginTop: spacing.xl,
  },
  emptyState: {
    marginTop: spacing.lg,
  },
  nextBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  nextBannerLeft: {
    fontSize: typography.caption.fontSize,
    color: colors.ink600,
  },
  nextBannerStrong: {
    fontWeight: '700',
    color: colors.ink900,
  },
  nextBannerRight: {
    fontSize: typography.caption.fontSize,
    fontWeight: '600',
    color: colors.accent,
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
  fab: {
    position: 'absolute',
    right: spacing.lg,
    bottom: spacing.xl,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.ink900,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  fabPlus: {
    fontSize: 28,
    lineHeight: 30,
    color: colors.surface,
    fontWeight: '400',
  },
});
