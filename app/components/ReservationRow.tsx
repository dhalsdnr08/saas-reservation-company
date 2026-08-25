import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import StaffAvatar from './StaffAvatar';
import StatusBadge from './StatusBadge';
import { formatDurationLabel, formatTimeRange } from '../lib/date';
import { getStaffColor } from '../lib/staffColor';
import { Reservation, ReservationStatus } from '../types/reservation';
import { Staff } from '../types/staff';
import { colors, shadow } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';
import { typography } from '../theme/typography';

export const STATUS_LABEL: Record<ReservationStatus, string> = {
  pending: '대기',
  confirmed: '확정',
  cancelled: '취소',
};

export const UNASSIGNED_LABEL = '담당 미배정';

interface ReservationRowProps {
  reservation: Reservation;
  // 팀 캘린더 공유 목록(현재 활성 직원만). 담당자 아바타 색 인덱싱도 이 배열 순서를 그대로 쓴다
  // (app/lib/staffColor.ts — 새 예약 폼 칩·컬럼 캘린더 헤더와 같은 색이 나오도록).
  staffOptions: Staff[];
  // 해제(revoked)된 직원이 과거 담당했던 예약도 이름을 계속 보여주기 위한 전체 직원 이름 맵
  // (outbox/design-staff-column-calendar-2026-08-06.md 1절 "미배정 컬럼" 요구사항).
  allStaffNameById: Record<string, string>;
  isPending: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  // 담당자 줄(rowStaffLine) 노출 여부. 캘린더 0~1명 타임라인 리스트는 직원이 한 명뿐이라(또는
  // 아예 없어) 정보값이 없으므로 false로 넘긴다(outbox/design-calendar-daily-views-2026-08-09.md
  // 3-3절). 2명/3명 이상 컬럼 그리드 호출부는 기본값(true)이라 영향 없음.
  showStaffLine?: boolean;
  // 2026-08-26 신규 — 홈 화면 타임라인처럼 "훑어보기 전용"으로 쓸 때 확정/취소 액션 버튼을 숨긴다
  // (탭하면 캘린더로 이동해서 액션하도록 유도, 홈에서 바로 상태를 바꾸지 않음). 기본값 false라
  // 기존 호출부(캘린더)는 영향 없음.
  readOnly?: boolean;
  testID?: string;
}

export default function ReservationRow({
  reservation,
  staffOptions,
  allStaffNameById,
  isPending,
  onConfirm,
  onCancel,
  showStaffLine = true,
  readOnly = false,
  testID,
}: ReservationRowProps) {
  const canConfirm = reservation.status === 'pending';
  const canCancel = reservation.status !== 'cancelled';
  const durationMinutes = Math.round(
    (new Date(reservation.end_at).getTime() - new Date(reservation.start_at).getTime()) / 60000,
  );

  const staffIndex = reservation.staff_id
    ? staffOptions.findIndex((member) => member.id === reservation.staff_id)
    : -1;
  const staffName = reservation.staff_id
    ? staffIndex >= 0
      ? staffOptions[staffIndex].name
      : allStaffNameById[reservation.staff_id] ?? UNASSIGNED_LABEL
    : null;

  // 카드 왼쪽 담당자 색 레일(outbox/design-notif-calendar-home-polish-2026-08-10.md A-3절).
  // TimelineReservationList의 카드 바깥 타임라인 레일(점+세로선, 시간 순서=중립)과는 별도 레이어라
  // 겹치지 않는다 — 이건 카드 테두리 자체(담당자=색상)다. showStaffLine=false 호출부(0~1명 타임라인)도
  // 항상 켜둔다(컴포넌트 하나가 항상 같은 규칙을 따르는 편이 유지보수상 단순함, 위 설계 문서 근거).
  const railColor = staffIndex >= 0 ? getStaffColor(staffIndex) : colors.ink400;

  return (
    <View
      style={[styles.row, { borderLeftWidth: 4, borderLeftColor: railColor }]}
      testID={testID ?? `reservation-row-${reservation.id}`}
    >
      <View style={styles.rowHeader}>
        <View style={styles.rowHeaderLeft}>
          <Text style={styles.rowTime}>{formatTimeRange(reservation.start_at, reservation.end_at)}</Text>
          <View style={styles.durationChip} testID={`reservation-duration-${reservation.id}`}>
            <Text style={styles.durationChipText}>⏱ {formatDurationLabel(durationMinutes)}</Text>
          </View>
        </View>
        <StatusBadge status={reservation.status} label={STATUS_LABEL[reservation.status]} />
      </View>
      <Text style={styles.rowService}>{reservation.service_name}</Text>
      {showStaffLine ? (
        <View style={styles.rowStaffLine} testID={`reservation-staff-${reservation.id}`}>
          {staffIndex >= 0 ? (
            <StaffAvatar name={staffOptions[staffIndex].name} index={staffIndex} size={12} />
          ) : null}
          <Text style={staffIndex >= 0 ? styles.rowStaffAssigned : styles.rowStaffUnassigned}>
            {staffName ?? UNASSIGNED_LABEL}
          </Text>
        </View>
      ) : null}
      <Text style={styles.rowCustomer}>
        {reservation.customer_name}
        {reservation.customer_phone ? ` · ${reservation.customer_phone}` : ''}
      </Text>
      {reservation.memo ? <Text style={styles.rowMemo}>{reservation.memo}</Text> : null}

      {readOnly ? null : (
      <View style={styles.rowActions}>
        {canConfirm ? (
          <Pressable
            style={styles.rowActionButton}
            onPress={onConfirm}
            disabled={isPending}
            testID={`confirm-reservation-${reservation.id}`}
          >
            {isPending ? <ActivityIndicator size="small" /> : <Text style={styles.rowActionText}>확정</Text>}
          </Pressable>
        ) : null}
        {canCancel ? (
          <Pressable
            style={[styles.rowActionButton, styles.rowActionButtonCancel]}
            onPress={onCancel}
            disabled={isPending}
            testID={`cancel-reservation-${reservation.id}`}
          >
            {isPending ? (
              <ActivityIndicator size="small" />
            ) : (
              <Text style={[styles.rowActionText, styles.rowActionTextCancel]}>취소</Text>
            )}
          </Pressable>
        ) : null}
      </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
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
  rowTime: {
    fontSize: typography.body.fontSize,
    fontWeight: '700',
    color: colors.ink900,
  },
  durationChip: {
    backgroundColor: colors.neutralSurface,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  durationChipText: {
    fontSize: typography.micro.fontSize,
    color: colors.ink600,
  },
  rowService: {
    fontSize: typography.body.fontSize,
    fontWeight: '600',
    color: colors.ink900,
    marginTop: spacing.xs,
  },
  rowStaffLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  rowStaffAssigned: {
    fontSize: typography.caption.fontSize + 1,
    fontWeight: '600',
    color: colors.ink600,
  },
  rowStaffUnassigned: {
    fontSize: typography.caption.fontSize,
    color: colors.ink400,
  },
  rowCustomer: {
    fontSize: typography.caption.fontSize + 1,
    color: colors.ink600,
  },
  rowMemo: {
    fontSize: typography.caption.fontSize,
    color: colors.ink400,
    marginTop: 2,
  },
  rowActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm + 2,
  },
  rowActionButton: {
    borderWidth: 1,
    borderColor: colors.ink900,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg - 2,
    paddingVertical: spacing.sm - 2,
    minHeight: 44,
    justifyContent: 'center',
  },
  rowActionButtonCancel: {
    borderColor: colors.ink400,
  },
  rowActionText: {
    fontSize: typography.caption.fontSize + 1,
    fontWeight: '600',
    color: colors.ink900,
  },
  rowActionTextCancel: {
    color: colors.ink400,
  },
});
