import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { DayAggregate } from '../store/useMonthlyCalendarStore';
import { buildMonthGridDateKeys, monthKeyFromDateKey, todayDateKey } from '../lib/date';
import { ReservationStatus } from '../types/reservation';
import { colors } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';
import { typography } from '../theme/typography';

const WEEKDAY_LABELS = ['월', '화', '수', '목', '금', '토', '일'];
const CELL_WIDTH_PERCENT = 100 / 7;

const DOT_COLOR: Record<ReservationStatus, string> = {
  pending: colors.accent,
  confirmed: colors.success,
  cancelled: colors.ink400,
};

const LEGEND_ITEMS: { status: ReservationStatus; label: string }[] = [
  { status: 'pending', label: '대기' },
  { status: 'confirmed', label: '확정' },
  { status: 'cancelled', label: '취소' },
];

interface MonthCalendarGridProps {
  monthKey: string; // "YYYY-MM"
  aggregatesByDate: Record<string, DayAggregate>;
  onDayPress: (dateKey: string) => void;
  testID?: string;
}

// 월별 캘린더 그리드(백로그 15번) — 7열(월~일) × 5~6행, dot 히트맵.
// dot은 "상태 종류"가 아니라 개별 예약을 나타낸다: 그날 예약을 start_at 오름차순 앞 3건만 dot으로
// 그리고, 4건째부터는 "+N"만 표기한다(4절). 이전/다음 달 필러 day는 dot을 그리지 않는다 — 그 달
// 데이터를 애초에 조회하지 않기 때문(7절 성능 설계와 직결, 필러 day 탭도 비활성).
export default function MonthCalendarGrid({ monthKey, aggregatesByDate, onDayPress, testID }: MonthCalendarGridProps) {
  const gridDateKeys = useMemo(() => buildMonthGridDateKeys(monthKey), [monthKey]);
  const today = todayDateKey();

  return (
    <View testID={testID}>
      <View style={styles.weekdayRow}>
        {WEEKDAY_LABELS.map((label) => (
          <View key={label} style={styles.weekdayCell}>
            <Text style={styles.weekdayText}>{label}</Text>
          </View>
        ))}
      </View>

      <View style={styles.grid}>
        {gridDateKeys.map((dateKey) => {
          const inMonth = monthKeyFromDateKey(dateKey) === monthKey;
          const isToday = dateKey === today;
          const aggregate = inMonth ? aggregatesByDate[dateKey] : undefined;
          const dayNumber = Number(dateKey.slice(8, 10));

          if (!inMonth) {
            return (
              <View key={dateKey} style={styles.cell} testID={`month-grid-filler-${dateKey}`}>
                <Text style={styles.fillerDayText}>{dayNumber}</Text>
              </View>
            );
          }

          return (
            <Pressable
              key={dateKey}
              style={[styles.cell, styles.cellTappable, isToday && styles.cellToday]}
              onPress={() => onDayPress(dateKey)}
              testID={`month-grid-day-${dateKey}`}
            >
              <Text style={styles.dayText}>{dayNumber}</Text>
              {aggregate ? (
                <>
                  <View style={styles.dotsRow}>
                    {aggregate.dotStatuses.map((status, index) => (
                      <View key={index} style={[styles.dot, { backgroundColor: DOT_COLOR[status] }]} />
                    ))}
                  </View>
                  {aggregate.overflowCount > 0 ? (
                    <Text style={styles.overflowText}>+{aggregate.overflowCount}</Text>
                  ) : null}
                </>
              ) : null}
            </Pressable>
          );
        })}
      </View>

      <View style={styles.legendRow} testID="month-grid-legend">
        {LEGEND_ITEMS.map((item) => (
          <View key={item.status} style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: DOT_COLOR[item.status] }]} />
            <Text style={styles.legendText}>{item.label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  weekdayRow: {
    flexDirection: 'row',
  },
  weekdayCell: {
    width: `${CELL_WIDTH_PERCENT}%`,
    alignItems: 'center',
    paddingBottom: spacing.xs,
  },
  weekdayText: {
    fontSize: typography.micro.fontSize,
    color: colors.ink400,
    fontWeight: '600',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cell: {
    width: `${CELL_WIDTH_PERCENT}%`,
    minHeight: 56,
    alignItems: 'center',
    paddingTop: spacing.xs,
    paddingBottom: spacing.sm,
    gap: 2,
  },
  cellTappable: {
    borderRadius: radius.sm,
  },
  cellToday: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.ink900,
    borderRadius: radius.md,
  },
  dayText: {
    fontSize: typography.body.fontSize,
    color: colors.ink900,
  },
  fillerDayText: {
    fontSize: typography.body.fontSize,
    color: colors.ink400,
  },
  dotsRow: {
    flexDirection: 'row',
    gap: 2,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  overflowText: {
    fontSize: typography.micro.fontSize,
    color: colors.ink400,
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.lg,
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  legendDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  legendText: {
    fontSize: typography.caption.fontSize,
    color: colors.ink600,
  },
});
