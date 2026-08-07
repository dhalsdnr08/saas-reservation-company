import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import StaffAvatar from './StaffAvatar';
import { formatTime } from '../lib/date';
import {
  GRID_ROW_HEIGHT,
  GRID_SLOT_MINUTES,
  buildGridSlots,
  computeGridRange,
  minutesSinceMidnight,
} from '../lib/scheduleGrid';
import { Reservation } from '../types/reservation';
import { Staff } from '../types/staff';
import { colors, statusColors } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';
import { typography } from '../theme/typography';

const TIME_COL_WIDTH = 52;
const STAFF_COL_WIDTH = 104;
const HEADER_ROW_HEIGHT = 76;
const UNASSIGNED_KEY = 'unassigned';
const UNASSIGNED_COLUMN_LABEL = '미배정';
const UNASSIGNED_FALLBACK_NAME = '이전 담당자';

interface Column {
  key: string;
  staff: Staff | null; // null = 미배정 컬럼
  index: number; // staffOptions 배열 순번(아바타 색 인덱싱용). 미배정은 -1.
}

interface StaffColumnCalendarProps {
  reservations: Reservation[];
  staffOptions: Staff[];
  allStaffNameById: Record<string, string>;
  selectedReservationId: string | null;
  onSelectReservation: (reservation: Reservation) => void;
  onEmptySlotPress: (staffId: string | null, time: string) => void;
}

// 활성 직원 2명 이상일 때 ReservationCalendarScreen이 단일 리스트 대신 렌더링하는 "직원별 컬럼 ×
// 시간대별 행" 그리드. 캘린더/제스처 라이브러리가 없어 RN 코어 컴포넌트만으로 구현한다
// (outbox/design-staff-column-calendar-2026-08-06.md, docs/design-system.md 4-8절).
export default function StaffColumnCalendar({
  reservations,
  staffOptions,
  allStaffNameById,
  selectedReservationId,
  onSelectReservation,
  onEmptySlotPress,
}: StaffColumnCalendarProps) {
  const { startMinutes, endMinutes } = useMemo(() => computeGridRange(reservations), [reservations]);
  const slots = useMemo(() => buildGridSlots(startMinutes, endMinutes), [startMinutes, endMinutes]);
  const bodyHeight = slots.length * GRID_ROW_HEIGHT;

  const activeStaffIds = useMemo(() => new Set(staffOptions.map((member) => member.id)), [staffOptions]);

  // 담당 미배정(staff_id === null) 예약뿐 아니라, 해제된 직원이 과거 담당했던 예약(staffOptions에는
  // 더 이상 없음)도 이 컬럼에 합류한다 — 정보가 완전히 사라지지 않도록 블록 안에는 원래 이름을 남긴다.
  const hasUnassigned = useMemo(
    () => reservations.some((r) => r.staff_id === null || !activeStaffIds.has(r.staff_id)),
    [reservations, activeStaffIds],
  );

  const columns: Column[] = useMemo(() => {
    const staffColumns = staffOptions.map((staff, index) => ({ key: staff.id, staff, index }));
    return hasUnassigned ? [...staffColumns, { key: UNASSIGNED_KEY, staff: null, index: -1 }] : staffColumns;
  }, [staffOptions, hasUnassigned]);

  const reservationsByColumn = useMemo(() => {
    const map = new Map<string, Reservation[]>();
    columns.forEach((column) => map.set(column.key, []));
    reservations.forEach((reservation) => {
      const key =
        reservation.staff_id && activeStaffIds.has(reservation.staff_id) ? reservation.staff_id : UNASSIGNED_KEY;
      map.get(key)?.push(reservation);
    });
    return map;
  }, [reservations, columns, activeStaffIds]);

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator
      style={styles.horizontalScroll}
      testID="staff-column-calendar"
    >
      <ScrollView stickyHeaderIndices={[0]} showsVerticalScrollIndicator style={styles.verticalScroll}>
        {/* 0번째 자식 = 헤더 행(sticky). 가로 스크롤과는 항상 같이 움직이고, 세로 스크롤 시에만 고정된다. */}
        <View style={styles.headerRow}>
          <View style={[styles.timeHeaderCell, { width: TIME_COL_WIDTH }]} />
          {columns.map((column) => (
            <ColumnHeader key={column.key} column={column} count={reservationsByColumn.get(column.key)?.length ?? 0} />
          ))}
        </View>

        <View style={styles.bodyRow}>
          <View style={[styles.timeAxis, { width: TIME_COL_WIDTH, height: bodyHeight }]}>
            {slots.map((label) => (
              <View key={label} style={styles.timeCell}>
                <Text style={styles.timeCellText}>{label}</Text>
              </View>
            ))}
          </View>

          {columns.map((column) => {
            const columnReservations = reservationsByColumn.get(column.key) ?? [];

            return (
              <View key={column.key} style={[styles.column, { width: STAFF_COL_WIDTH, height: bodyHeight }]}>
                {slots.map((label, slotIndex) => {
                  const slotStart = startMinutes + slotIndex * GRID_SLOT_MINUTES;
                  const covered = columnReservations.some((reservation) => {
                    const start = minutesSinceMidnight(reservation.start_at);
                    const end = minutesSinceMidnight(reservation.end_at);
                    return start < slotStart + GRID_SLOT_MINUTES && end > slotStart;
                  });

                  return (
                    <View key={label} style={styles.cell}>
                      {covered ? null : (
                        <Pressable
                          style={styles.emptySlot}
                          onPress={() => onEmptySlotPress(column.staff?.id ?? null, label)}
                          testID={`empty-slot-${column.key}-${label}`}
                        />
                      )}
                    </View>
                  );
                })}

                {columnReservations.map((reservation) => {
                  const startM = minutesSinceMidnight(reservation.start_at);
                  const endM = minutesSinceMidnight(reservation.end_at);
                  const top = ((startM - startMinutes) / GRID_SLOT_MINUTES) * GRID_ROW_HEIGHT;
                  const height = Math.max(
                    ((endM - startM) / GRID_SLOT_MINUTES) * GRID_ROW_HEIGHT - 2,
                    GRID_ROW_HEIGHT - 4,
                  );
                  const tone = statusColors[reservation.status];
                  const isSelected = selectedReservationId === reservation.id;
                  const revokedStaffName =
                    column.key === UNASSIGNED_KEY && reservation.staff_id
                      ? allStaffNameById[reservation.staff_id] ?? UNASSIGNED_FALLBACK_NAME
                      : null;

                  return (
                    <Pressable
                      key={reservation.id}
                      onPress={() => onSelectReservation(reservation)}
                      style={[
                        styles.block,
                        {
                          top,
                          height,
                          backgroundColor: tone.bg,
                          borderColor: isSelected ? colors.accent : 'transparent',
                        },
                      ]}
                      testID={`grid-reservation-${reservation.id}`}
                    >
                      <Text style={[styles.blockService, { color: tone.text }]} numberOfLines={1}>
                        {reservation.service_name}
                      </Text>
                      {height >= GRID_ROW_HEIGHT - 6 ? (
                        <Text style={[styles.blockTime, { color: tone.text }]} numberOfLines={1}>
                          {formatTime(reservation.start_at)}
                          {revokedStaffName ? ` · ${revokedStaffName}` : ''}
                        </Text>
                      ) : null}
                    </Pressable>
                  );
                })}
              </View>
            );
          })}
        </View>
      </ScrollView>
    </ScrollView>
  );
}

function ColumnHeader({ column, count }: { column: Column; count: number }) {
  return (
    <View style={[styles.staffHeaderCell, { width: STAFF_COL_WIDTH }]} testID={`staff-column-header-${column.key}`}>
      {column.staff ? (
        <StaffAvatar name={column.staff.name} index={column.index} size={24} />
      ) : (
        <View style={styles.unassignedAvatar} />
      )}
      <Text style={styles.staffHeaderName} numberOfLines={1}>
        {column.staff ? column.staff.name : UNASSIGNED_COLUMN_LABEL}
      </Text>
      <Text style={styles.staffHeaderCount}>{count}건</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  horizontalScroll: {
    maxHeight: 420,
  },
  verticalScroll: {
    backgroundColor: colors.surface,
  },
  headerRow: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  timeHeaderCell: {
    height: HEADER_ROW_HEIGHT,
    borderRightWidth: 1,
    borderColor: colors.border,
  },
  staffHeaderCell: {
    height: HEADER_ROW_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    paddingVertical: spacing.xs,
    borderRightWidth: 1,
    borderColor: colors.border,
  },
  unassignedAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.ink400,
  },
  staffHeaderName: {
    fontSize: typography.label.fontSize,
    fontWeight: typography.label.fontWeight,
    color: colors.ink900,
    maxWidth: STAFF_COL_WIDTH - spacing.sm,
  },
  staffHeaderCount: {
    fontSize: typography.caption.fontSize - 1,
    color: colors.ink600,
  },
  bodyRow: {
    flexDirection: 'row',
  },
  timeAxis: {},
  timeCell: {
    height: GRID_ROW_HEIGHT,
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderColor: colors.border,
    paddingTop: 2,
    paddingLeft: 2,
  },
  timeCellText: {
    fontSize: typography.micro.fontSize,
    color: colors.ink400,
  },
  column: {
    position: 'relative',
    borderRightWidth: 1,
    borderColor: colors.border,
  },
  cell: {
    height: GRID_ROW_HEIGHT,
    borderBottomWidth: 1,
    borderColor: colors.border,
  },
  emptySlot: {
    flex: 1,
    margin: 2,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.border,
    borderRadius: radius.sm,
  },
  block: {
    position: 'absolute',
    left: 2,
    right: 2,
    borderWidth: 2,
    borderRadius: radius.sm,
    paddingHorizontal: spacing.xs,
    paddingVertical: 2,
    justifyContent: 'center',
    overflow: 'hidden',
  },
  blockService: {
    fontSize: typography.label.fontSize - 1,
    fontWeight: '600',
  },
  blockTime: {
    fontSize: typography.micro.fontSize,
  },
});
