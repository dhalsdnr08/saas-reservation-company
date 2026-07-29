import { StyleSheet, Text, View } from 'react-native';
import { statusColors } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';
import { typography } from '../theme/typography';

type Status = keyof typeof statusColors;

interface StatusBadgeProps {
  status: Status;
  label: string;
  testID?: string;
}

// docs/design-system.md 1-2절(상태 배지 공통 매핑)·4-5절(배지 스타일)을 그대로 따르는 공용 배지.
export default function StatusBadge({ status, label, testID }: StatusBadgeProps) {
  const tone = statusColors[status];
  return (
    <View style={[styles.badge, { backgroundColor: tone.bg }]} testID={testID}>
      <Text style={[styles.text, { color: tone.text }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  text: {
    fontSize: typography.caption.fontSize,
    fontWeight: '600',
  },
});
