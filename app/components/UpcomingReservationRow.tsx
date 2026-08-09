import { Pressable, StyleSheet, Text, View } from 'react-native';
import CustomerAvatar from './CustomerAvatar';
import { STATUS_LABEL, UNASSIGNED_LABEL } from './ReservationRow';
import StaffAvatar from './StaffAvatar';
import StatusBadge from './StatusBadge';
import { formatTime } from '../lib/date';
import { UpcomingReservation } from '../store/useHomeDashboardStore';
import { Staff } from '../types/staff';
import { colors, shadow } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';
import { typography } from '../theme/typography';

interface UpcomingReservationRowProps {
  reservation: UpcomingReservation;
  // 팀 캘린더 공유 목록(현재 활성 직원만) — ReservationRow와 동일하게 이 배열 순서로 아바타 색을
  // 인덱싱한다(app/lib/staffColor.ts).
  staffOptions: Staff[];
  allStaffNameById: Record<string, string>;
  onPress: () => void;
  testID?: string;
}

// 홈 화면 "다음 예약" 행(백로그 14-5, 높이 약 60px, 전체 탭 가능). ReservationRow의 담당자 표시
// 패턴(rowStaffLine)을 그대로 재사용하되, 좌측에 고객 이니셜 아바타를 추가한 압축 레이아웃
// (outbox/design-home-density-2026-08-08.md 2절).
export default function UpcomingReservationRow({
  reservation,
  staffOptions,
  allStaffNameById,
  onPress,
  testID,
}: UpcomingReservationRowProps) {
  const staffIndex = reservation.staffId
    ? staffOptions.findIndex((member) => member.id === reservation.staffId)
    : -1;
  const staffName = reservation.staffId
    ? staffIndex >= 0
      ? staffOptions[staffIndex].name
      : allStaffNameById[reservation.staffId] ?? UNASSIGNED_LABEL
    : null;

  return (
    <Pressable style={styles.row} onPress={onPress} testID={testID}>
      <CustomerAvatar name={reservation.customerName} size={32} />
      <View style={styles.textCol}>
        <Text style={styles.timeService} numberOfLines={1}>
          {formatTime(reservation.startAt)} · {reservation.serviceName}
        </Text>
        <View style={styles.staffLine}>
          {staffIndex >= 0 ? <StaffAvatar name={staffOptions[staffIndex].name} index={staffIndex} size={12} /> : null}
          <Text style={staffIndex >= 0 ? styles.staffAssigned : styles.staffUnassigned}>
            {staffName ?? UNASSIGNED_LABEL}
          </Text>
        </View>
      </View>
      <StatusBadge status={reservation.status} label={STATUS_LABEL[reservation.status]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 60,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  textCol: {
    flex: 1,
    gap: 2,
  },
  timeService: {
    fontSize: typography.label.fontSize,
    fontWeight: '600',
    color: colors.ink900,
  },
  staffLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  staffAssigned: {
    fontSize: typography.caption.fontSize,
    fontWeight: '600',
    color: colors.ink600,
  },
  staffUnassigned: {
    fontSize: typography.caption.fontSize,
    color: colors.ink400,
  },
});
