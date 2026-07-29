import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';
import { spacing, radius, touchHitSlop } from '../theme/spacing';
import { typography } from '../theme/typography';

interface ConsentCheckboxProps {
  checked: boolean;
  onToggle: () => void;
  label: string;
  testID?: string;
}

// docs/design-system.md 4-4절(체크박스)·3절(터치 타겟) 기준 공용 동의 체크박스.
// 시각 크기는 20x20을 유지하고 hitSlop으로 탭 영역만 44px까지 넓힌다.
export default function ConsentCheckbox({ checked, onToggle, label, testID }: ConsentCheckboxProps) {
  return (
    <Pressable style={styles.row} onPress={onToggle} hitSlop={touchHitSlop} testID={testID}>
      <View style={[styles.checkbox, checked && styles.checkboxChecked]}>
        {checked ? <Text style={styles.checkboxMark}>✓</Text> : null}
      </View>
      <Text style={styles.label}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md - 2,
    marginTop: spacing.xl,
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.ink400,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  checkboxChecked: {
    backgroundColor: colors.ink900,
    borderColor: colors.ink900,
  },
  checkboxMark: {
    color: colors.surface,
    fontSize: typography.label.fontSize,
    fontWeight: '700',
  },
  label: {
    flex: 1,
    fontSize: typography.caption.fontSize,
    color: colors.ink600,
    lineHeight: 18,
  },
});
