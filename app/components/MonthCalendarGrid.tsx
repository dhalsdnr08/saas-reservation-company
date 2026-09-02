import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { DayAggregate } from '../store/useMonthlyCalendarStore';
import { buildMonthGridDateKeys, monthKeyFromDateKey, todayDateKey } from '../lib/date';
import { colors } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';
import { typography } from '../theme/typography';

const WEEKDAY_LABELS = ['월', '화', '수', '목', '금', '토', '일'];
const CELL_WIDTH_PERCENT = 100 / 7;

interface MonthCalendarGridProps {
  monthKey: string; // "YYYY-MM"
  aggregatesByDate: Record<string, DayAggregate>;
  // 2026-08-26 신규 — 인라인으로 펼치는 "선택된 날짜"(모달 팝업 폐지, ReservationCalendarScreen 참고).
  // null이면 아무 날짜도 선택되지 않은 상태.
  selectedDateKey: string | null;
  onDayPress: (dateKey: string) => void;
  testID?: string;
}

// 월별 캘린더 그리드(백로그 15번) — 7열(월~일) × 5~6행.
// 2026-08-26 전면 재작업 — "사장님 화면 (타임라인).dc.html" L-04 반영으로 상태별 dot 히트맵을
// 버리고 그날 총 건수를 숫자로 직접 보여준다(dot은 개별 예약을, 새 시안은 "며칠에 몇 건"이라는
// 밀도만 전달하면 충분하다고 판단 — 상태 구분은 아래 인라인 리스트에서 배지로 이미 보여준다).
// 그에 따라 상태별 legend도 더 이상 의미가 없어 제거했다. 이전/다음 달 필러 day는 여전히 숫자를
// 그리지 않는다 — 그 달 데이터를 애초에 조회하지 않기 때문(7절 성능 설계와 직결).
export default function MonthCalendarGrid({
  monthKey,
  aggregatesByDate,
  selectedDateKey,
  onDayPress,
  testID,
}: MonthCalendarGridProps) {
  const gridDateKeys = useMemo(() => buildMonthGridDateKeys(monthKey), [monthKey]);
  const today = todayDateKey();

  // 2026-09-03 신규 — 그리드 위 월별 통계 헤더. 그리드 셀이 이미 보여주는 "그날 총 건수"를
  // 달 단위로 합산한 것뿐이라 별도 조회 없이 aggregatesByDate만으로 계산한다(취소 포함 —
  // 셀 숫자와 동일 기준). 이전/다음 달 필러 day는 애초에 조회 대상이 아니므로 자연히 제외된다.
  const summary = useMemo(() => {
    let total = 0;
    let activeDays = 0;
    let busiestCount = 0;
    for (const [dateKey, aggregate] of Object.entries(aggregatesByDate)) {
      if (monthKeyFromDateKey(dateKey) !== monthKey || aggregate.totalCount <= 0) continue;
      total += aggregate.totalCount;
      activeDays += 1;
      if (aggregate.totalCount > busiestCount) busiestCount = aggregate.totalCount;
    }
    return { total, activeDays, busiestCount };
  }, [aggregatesByDate, monthKey]);

  return (
    <View testID={testID}>
      <View style={styles.summaryBar} testID="month-summary-bar">
        {summary.total > 0 ? (
          <>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryValue}>{summary.total}</Text>
              <Text style={styles.summaryLabel}>총 예약</Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryItem}>
              <Text style={styles.summaryValue}>{summary.activeDays}</Text>
              <Text style={styles.summaryLabel}>예약일</Text>
            </View>
            <View style={styles.summaryDivider} />
            <View style={styles.summaryItem}>
              <Text style={styles.summaryValue}>{summary.busiestCount}</Text>
              <Text style={styles.summaryLabel}>최다 예약</Text>
            </View>
          </>
        ) : (
          <Text style={styles.summaryEmpty}>이번 달은 아직 예약이 없어요</Text>
        )}
      </View>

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
          const isSelected = dateKey === selectedDateKey;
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
              style={[
                styles.cell,
                styles.cellTappable,
                isToday && !isSelected && styles.cellToday,
                isSelected && styles.cellSelected,
              ]}
              onPress={() => onDayPress(dateKey)}
              testID={`month-grid-day-${dateKey}`}
            >
              <Text style={[styles.dayText, isSelected && styles.dayTextSelected]}>{dayNumber}</Text>
              {aggregate && aggregate.totalCount > 0 ? (
                <Text style={[styles.countText, isSelected && styles.countTextSelected]}>{aggregate.totalCount}건</Text>
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  summaryBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    backgroundColor: colors.neutralSurface,
    borderRadius: radius.lg,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.sm,
    marginBottom: spacing.md,
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  summaryValue: {
    fontSize: typography.title.fontSize,
    fontWeight: typography.title.fontWeight,
    fontFamily: typography.title.fontFamily,
    color: colors.ink900,
  },
  summaryLabel: {
    fontSize: typography.micro.fontSize,
    color: colors.ink400,
  },
  summaryDivider: {
    width: 1,
    alignSelf: 'stretch',
    backgroundColor: colors.border,
    marginVertical: spacing.xs,
  },
  summaryEmpty: {
    flex: 1,
    textAlign: 'center',
    fontSize: typography.caption.fontSize,
    color: colors.ink400,
  },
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
    minHeight: 44,
    alignItems: 'center',
    paddingTop: spacing.xs,
    paddingBottom: spacing.sm,
    gap: 1,
  },
  cellTappable: {
    borderRadius: radius.sm,
  },
  cellToday: {
    borderWidth: 1.5,
    borderColor: colors.accent,
    borderRadius: radius.md,
  },
  cellSelected: {
    backgroundColor: colors.accent,
    borderRadius: radius.md,
  },
  dayText: {
    fontSize: typography.caption.fontSize + 1,
    color: colors.ink900,
  },
  dayTextSelected: {
    fontWeight: '700',
    color: colors.surface,
  },
  fillerDayText: {
    fontSize: typography.caption.fontSize + 1,
    color: colors.ink300,
  },
  countText: {
    fontSize: typography.micro.fontSize,
    fontWeight: '700',
    color: colors.accent,
  },
  countTextSelected: {
    color: colors.surface,
  },
});
