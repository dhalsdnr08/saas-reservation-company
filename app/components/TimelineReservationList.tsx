import { StyleSheet, Text, View } from 'react-native';
import ReservationRow from './ReservationRow';
import { formatDurationLabel, formatTime } from '../lib/date';
import { Reservation } from '../types/reservation';
import { Staff } from '../types/staff';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { typography } from '../theme/typography';

interface TimelineReservationListProps {
  // 이미 start_at 오름차순으로 정렬돼 있어야 한다(useReservationCalendarStore.fetchReservations가
  // 이미 이 순서로 조회함).
  reservations: Reservation[];
  staffOptions: Staff[];
  allStaffNameById: Record<string, string>;
  actionPendingId: string | null;
  onConfirm: (reservationId: string) => void;
  onCancel: (reservationId: string) => void;
  // 요약 줄의 "오늘"/"이 날짜" 표기 분기용(선택된 날짜가 실제 오늘이 아닐 수 있음 —
  // outbox/design-emptystate-upgrade-2026-08-09.md 5절이 지적한 것과 동일한 문제를 요약 줄에도 적용).
  isToday?: boolean;
  testID?: string;
}

function diffMinutes(fromIso: string, toIso: string): number {
  return Math.round((new Date(toIso).getTime() - new Date(fromIso).getTime()) / 60000);
}

// 캘린더 일별 뷰 — 활성 직원 0~1명(또는 3명 이상 필터칩에서 직원 1명 선택) 전용 세로 타임라인
// 리스트. 요약 줄 + 카드 왼쪽 레일(점+세로선) + 카드 사이 공백 캡션을 얹는다
// (outbox/design-calendar-daily-views-2026-08-09.md 3절, 5-2절 재사용).
export default function TimelineReservationList({
  reservations,
  staffOptions,
  allStaffNameById,
  actionPendingId,
  onConfirm,
  onCancel,
  isToday = true,
  testID,
}: TimelineReservationListProps) {
  const dayWord = isToday ? '오늘' : '이 날짜';
  const summaryLine =
    reservations.length > 0
      ? `${dayWord} ${reservations.length}건 · ${formatTime(reservations[0].start_at)} 첫 예약 · ${formatTime(
          reservations[reservations.length - 1].start_at,
        )} 마지막 예약`
      : null;

  return (
    <View testID={testID}>
      {summaryLine ? <Text style={styles.summaryLine}>{summaryLine}</Text> : null}

      {reservations.map((reservation, index) => {
        const isLast = index === reservations.length - 1;
        const next = reservations[index + 1];
        const gapMinutes = next ? diffMinutes(reservation.end_at, next.start_at) : 0;

        return (
          <View key={reservation.id} style={styles.itemRow}>
            <View style={styles.railColumn}>
              <View style={styles.railDot} />
              {!isLast ? <View style={styles.railLine} /> : null}
            </View>
            <View style={styles.cardColumn}>
              <ReservationRow
                reservation={reservation}
                staffOptions={staffOptions}
                allStaffNameById={allStaffNameById}
                showStaffLine={false}
                isPending={actionPendingId === reservation.id}
                onConfirm={() => onConfirm(reservation.id)}
                onCancel={() => onCancel(reservation.id)}
              />
              {!isLast && gapMinutes > 0 ? (
                <Text style={styles.gapCaption}>{formatDurationLabel(gapMinutes)} 공백</Text>
              ) : null}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const RAIL_COLUMN_WIDTH = 20;

const styles = StyleSheet.create({
  summaryLine: {
    fontSize: typography.caption.fontSize + 1,
    color: colors.ink600,
    marginBottom: spacing.md,
  },
  itemRow: {
    flexDirection: 'row',
  },
  railColumn: {
    width: RAIL_COLUMN_WIDTH,
    alignItems: 'center',
  },
  railDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.ink900,
    marginTop: spacing.md,
  },
  railLine: {
    flex: 1,
    width: 1,
    backgroundColor: colors.border,
    marginTop: 2,
  },
  cardColumn: {
    flex: 1,
  },
  gapCaption: {
    fontSize: typography.micro.fontSize,
    color: colors.ink400,
    textAlign: 'center',
    marginTop: -spacing.sm,
    marginBottom: spacing.sm,
  },
});
