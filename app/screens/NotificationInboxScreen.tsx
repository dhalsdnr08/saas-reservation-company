import { useEffect } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';
import { formatDateTimeShort } from '../lib/date';
import { NOTIFICATION_EVENT_LABEL, NOTIFICATION_EVENT_TONE } from '../lib/notificationMessage';
import { useNotificationInboxStore } from '../store/useNotificationInboxStore';
import { NotificationInboxItem } from '../types/notification';
import { Shop } from '../types/shop';
import { colors, shadow } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';
import { typography } from '../theme/typography';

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
        <StatusBadge status={NOTIFICATION_EVENT_TONE[item.eventType]} label={NOTIFICATION_EVENT_LABEL[item.eventType]} />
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
