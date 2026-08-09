import { StyleSheet, Text, View } from 'react-native';
import { colors, shadow } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';
import { typography } from '../theme/typography';

const DAY_LABELS = ['월', '화', '수', '목', '금', '토', '일'];
const BAR_MAX_HEIGHT = 40;
const BAR_MIN_HEIGHT = 2;

interface WeeklySummaryCardProps {
  total: number;
  // 월~일, 7칸. 취소 제외(weekReservationCount와 동일 필터).
  dailyCounts: number[];
  // 오늘 요일 인덱스(0=월 ... 6=일).
  todayIndex: number;
  newCustomers: number;
  pendingCount: number;
  testID?: string;
}

// 홈 화면 "이번 주 요약" 카드(백로그 14-5). 기존 statsRow의 "이번 주 예약" 칸을 승격시켜 대체하고,
// 신규 고객/미확정 지표는 하단 보조 텍스트로 흡수한다(outbox/design-home-density-2026-08-08.md 3절).
export default function WeeklySummaryCard({
  total,
  dailyCounts,
  todayIndex,
  newCustomers,
  pendingCount,
  testID,
}: WeeklySummaryCardProps) {
  const maxCount = Math.max(...dailyCounts, 1);

  return (
    <View style={styles.card} testID={testID}>
      <View style={styles.headerRow}>
        <Text style={styles.label}>이번 주 예약</Text>
        <Text style={styles.headline}>{total}건</Text>
      </View>

      {total === 0 ? <Text style={styles.zeroCaption}>이번 주 예약이 아직 없어요</Text> : null}

      <View style={styles.chartRow}>
        {dailyCounts.map((count, index) => {
          const isToday = index === todayIndex;
          const barHeight =
            count === 0 ? BAR_MIN_HEIGHT : Math.max(BAR_MIN_HEIGHT, Math.round((count / maxCount) * BAR_MAX_HEIGHT));

          return (
            <View key={index} style={styles.dayColumn} testID={`weekly-summary-day-${index}`}>
              <View style={styles.barTrack}>
                <View
                  style={[styles.bar, { height: barHeight, backgroundColor: isToday ? colors.ink900 : colors.ink400 }]}
                />
              </View>
              <Text style={[styles.dayLabel, isToday ? styles.dayLabelToday : null]}>{DAY_LABELS[index]}</Text>
              <View style={[styles.todayDot, { opacity: isToday ? 1 : 0 }]} />
            </View>
          );
        })}
      </View>

      <View style={styles.footerDivider} />
      <Text style={styles.footerText}>
        신규 고객 {newCustomers}명 · 미확정 {pendingCount}건
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    gap: spacing.sm,
    ...shadow.card,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    fontSize: typography.caption.fontSize,
    color: colors.ink600,
  },
  headline: {
    fontSize: typography.title.fontSize,
    fontWeight: '700',
    color: colors.ink900,
  },
  zeroCaption: {
    fontSize: typography.caption.fontSize,
    color: colors.ink400,
  },
  chartRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    marginTop: spacing.xs,
  },
  dayColumn: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  barTrack: {
    height: BAR_MAX_HEIGHT,
    justifyContent: 'flex-end',
  },
  bar: {
    width: 18,
    borderRadius: 3,
  },
  dayLabel: {
    fontSize: typography.micro.fontSize,
    color: colors.ink400,
  },
  dayLabelToday: {
    color: colors.ink900,
    fontWeight: '700',
  },
  todayDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.accent,
  },
  footerDivider: {
    height: 1,
    backgroundColor: colors.border,
    marginTop: spacing.xs,
  },
  footerText: {
    fontSize: typography.caption.fontSize,
    color: colors.ink600,
  },
});
