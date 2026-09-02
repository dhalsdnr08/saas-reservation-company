import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { Pressable } from 'react-native';
import { shiftDateKey, todayDateKey, weekdayShortLabel } from '../lib/date';
import { colors } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';
import { typography } from '../theme/typography';

const DAYS_BEFORE = 3;
const DAYS_AFTER = 3;

interface WeekDayStripProps {
  selectedDateKey: string;
  onSelect: (dateKey: string) => void;
  testID?: string;
}

// "사장님 화면 (타임라인).dc.html" L-01c/L-02 상단의 요일 스트립. 선택된 날짜를 중심으로 앞뒤 3일씩
// (총 7일)을 보여주고, 선택된 날짜만 밑줄로 강조한다 — 홈(오늘 고정 위치에서 다른 날짜를 탭하면
// 캘린더 해당 날짜로 이동)과 캘린더 일별 뷰(같은 주 안에서 빠르게 날짜만 바꿈) 양쪽에서 재사용한다.
export default function WeekDayStrip({ selectedDateKey, onSelect, testID }: WeekDayStripProps) {
  const today = todayDateKey();
  const days = Array.from({ length: DAYS_BEFORE + DAYS_AFTER + 1 }, (_, i) =>
    shiftDateKey(selectedDateKey, i - DAYS_BEFORE),
  );

  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.row} testID={testID}>
      {days.map((dateKey) => {
        const isSelected = dateKey === selectedDateKey;
        const isToday = dateKey === today;
        const dayNumber = Number(dateKey.slice(8, 10));
        return (
          <Pressable
            key={dateKey}
            style={styles.item}
            onPress={() => onSelect(dateKey)}
            testID={testID ? `${testID}-${dateKey}` : undefined}
          >
            <Text style={[styles.weekday, isSelected && styles.weekdaySelected]}>{weekdayShortLabel(dateKey)}</Text>
            <Text style={[styles.dayNumber, isSelected && styles.dayNumberSelected, isToday && !isSelected && styles.dayNumberToday]}>
              {dayNumber}
            </Text>
            <View style={[styles.underline, isSelected && styles.underlineSelected]} />
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: {
    flexGrow: 0,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  item: {
    alignItems: 'center',
    gap: spacing.xs - 2,
    paddingHorizontal: spacing.sm + 2,
    paddingBottom: spacing.sm,
  },
  weekday: {
    fontSize: typography.caption.fontSize,
    color: colors.ink400,
  },
  weekdaySelected: {
    fontWeight: '700',
    color: colors.accent,
  },
  dayNumber: {
    fontSize: typography.body.fontSize,
    color: colors.ink400,
  },
  dayNumberToday: {
    color: colors.ink900,
  },
  dayNumberSelected: {
    fontWeight: '700',
    color: colors.accent,
  },
  underline: {
    width: 20,
    height: 2,
    borderRadius: radius.sm,
    backgroundColor: 'transparent',
  },
  underlineSelected: {
    backgroundColor: colors.accent,
  },
});
