import { useEffect } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';
import { CancelledEventIcon, ReminderBellIcon } from '../components/icons';
import { formatDateTimeShort } from '../lib/date';
import { NOTIFICATION_EVENT_ICON_TONE, NOTIFICATION_EVENT_LABEL, NOTIFICATION_EVENT_TONE } from '../lib/notificationMessage';
import { useNotificationInboxStore } from '../store/useNotificationInboxStore';
import { NotificationEventType, NotificationInboxItem } from '../types/notification';
import { Shop } from '../types/shop';
import { colors, shadow } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';
import { typography } from '../theme/typography';

// 신규예약/확정/변경은 새 View 도형 없이 기존 글리프를 재사용한다(취소=X, 리마인드=종만 신규 도형).
const NOTIFICATION_EVENT_GLYPH: Partial<Record<NotificationEventType, string>> = {
  reservation_created: '▦',
  reservation_confirmed: '✓',
  reservation_changed: '⇄',
};

// 알림함 행 왼쪽 이벤트 아이콘(원 32px + 아이콘 16px) — outbox/design-notif-calendar-home-polish-2026-08-10.md
// 1-3·1-4절.
function NotificationEventIcon({ eventType }: { eventType: NotificationEventType }) {
  const tone = NOTIFICATION_EVENT_ICON_TONE[eventType];
  const isReminder = eventType === 'reminder_3d' || eventType === 'reminder_1d' || eventType === 'reminder_dayof';
  return (
    <View
      style={[styles.eventIconCircle, { backgroundColor: tone.bg }]}
      testID={`notification-icon-${eventType}`}
    >
      {eventType === 'reservation_cancelled' ? (
        <CancelledEventIcon color={tone.color} size={16} />
      ) : isReminder ? (
        <ReminderBellIcon color={tone.color} size={16} />
      ) : (
        <Text style={[styles.eventIconGlyph, { color: tone.color }]}>{NOTIFICATION_EVENT_GLYPH[eventType]}</Text>
      )}
    </View>
  );
}

interface NotificationInboxScreenProps {
  shop: Shop;
}

export default function NotificationInboxScreen({ shop }: NotificationInboxScreenProps) {
  const { items, pollErrorMessage, markAllRead } = useNotificationInboxStore();

  // 이 화면을 열람하는 것 자체가 "확인함" 처리다. 인앱 알림함은 서버에 읽음 상태를 저장하지 않는
  // 로컬 상태이므로(알려진 범위 밖: 기기별로 안 읽음 배지가 따로 관리됨), 화면 진입 시 배지만 초기화한다.
  useEffect(() => {
    markAllRead();
  }, [markAllRead]);

  return (
    <View style={styles.flex}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>알림</Text>
        <Text style={styles.shopName}>{shop.name}</Text>
      </View>

      {pollErrorMessage ? (
        <Text style={styles.errorText} testID="notification-poll-error">
          {pollErrorMessage}
        </Text>
      ) : null}

      {items.length === 0 ? (
        <EmptyState
          icon="notification"
          title="아직 알림이 없습니다"
          subtitle="예약이 들어오면 여기서 확인할 수 있어요"
          size="lg"
          testID="notification-inbox-empty"
          style={styles.emptyState}
        />
      ) : (
        <FlatList
          testID="notification-inbox-list"
          data={items}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => <NotificationRow item={item} />}
        />
      )}
    </View>
  );
}

function NotificationRow({ item }: { item: NotificationInboxItem }) {
  return (
    <View style={styles.row} testID={`notification-row-${item.id}`}>
      <View style={styles.rowHeader}>
        <View style={styles.rowHeaderLeft}>
          <NotificationEventIcon eventType={item.eventType} />
          <StatusBadge status={NOTIFICATION_EVENT_TONE[item.eventType]} label={NOTIFICATION_EVENT_LABEL[item.eventType]} />
        </View>
        <Text style={styles.rowTime}>{formatDateTimeShort(item.createdAt)}</Text>
      </View>
      <Text style={styles.rowMessage}>{item.message}</Text>
      {item.status === 'failed' ? (
        <View style={styles.failureBox} testID={`notification-row-failed-${item.id}`}>
          <Text style={styles.failureLabel}>발송 실패</Text>
          <Text style={styles.failureReason}>{item.errorMessage ?? '알 수 없는 오류가 발생했어요.'}</Text>
        </View>
      ) : null}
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
  emptyState: {
    marginTop: spacing.xxl + 4,
    paddingHorizontal: spacing.xxl,
  },
  errorText: {
    color: colors.danger,
    fontSize: typography.caption.fontSize + 1,
    marginHorizontal: spacing.xxl - 4,
    marginBottom: spacing.md,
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
  rowHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  eventIconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eventIconGlyph: {
    fontSize: 16,
    fontWeight: '700',
    lineHeight: 18,
  },
  rowTime: {
    fontSize: typography.caption.fontSize,
    color: colors.ink400,
  },
  rowMessage: {
    fontSize: typography.body.fontSize,
    color: colors.ink900,
  },
  failureBox: {
    marginTop: spacing.xs,
    padding: spacing.sm + 2,
    borderRadius: radius.md,
    backgroundColor: colors.dangerTint,
    gap: 2,
  },
  failureLabel: {
    fontSize: typography.micro.fontSize,
    fontWeight: '700',
    color: colors.danger,
  },
  failureReason: {
    fontSize: typography.caption.fontSize,
    color: colors.danger,
  },
});
