import { StyleSheet, View, ViewStyle } from 'react-native';
import { colors, shadow } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';

// docs/design-system.md 4-3절 "카드" 공용 컴포넌트. 백로그 14-1(배경/카드 대비 강화, 2026-08-08)에서
// 신설 — 그 전까지는 화면마다 같은 카드 스타일(surface 배경 + border 1px + radius.lg + shadow.card)을
// StyleSheet로 각자 복붙하고 있었음(outbox/design-bg-contrast-2026-08-06.md 4절 지적).
// 기존 화면들은 이미 동일한 스타일을 로컬 StyleSheet에 갖고 있어 이번 사이클에서는 그대로 두고
// (리스크 있는 대규모 JSX 교체 대신 그림자만 각 스타일에 직접 추가함), 이 컴포넌트는 새 화면/카드를
// 만들 때부터 재사용하도록 제공한다.
type CardProps = {
  children: React.ReactNode;
  style?: ViewStyle | ViewStyle[];
};

export default function Card({ children, style }: CardProps) {
  return <View style={[styles.card, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.lg,
    ...shadow.card,
  },
});
