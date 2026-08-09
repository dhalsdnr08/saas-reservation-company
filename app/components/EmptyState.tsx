// 공용 빈 상태 컴포넌트 — docs/design-system.md 4-9절, outbox/design-icon-set-2026-08-07.md 5·6절.
// 모드 B(빈 상태 히어로 아이콘): neutralSurface 배경 72px 원 + 28px ink.400 아이콘 + 타이틀 + 서브텍스트.
// 아이콘 색은 항상 중립(ink.400)으로 통일 — accent/상태색을 빈 상태에 쓰지 않는다(3절, ReviewsScreen 색 보정 참고).
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { CustomerIcon, NoDataIcon, PaymentIcon, ServiceIcon, TeamIcon } from './icons';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { typography } from '../theme/typography';

const HERO_ICON_SIZE = 28;

// docs/design-system.md 6-2절 레지스트리 id 중 모드 B(빈 상태)로 쓰이는 것만.
export type EmptyStateIconId =
  | 'calendar'
  | 'customer'
  | 'team'
  | 'notification'
  | 'service'
  | 'payment'
  | 'no-data'
  | 'rating'
  | 'broken-link';

// 글리프로 표현하는 아이콘(6-2절). View 도형 아이콘(customer/team/service/payment/no-data)은 아래 switch에서 처리.
const GLYPH_BY_ICON: Partial<Record<EmptyStateIconId, string>> = {
  calendar: '▦',
  notification: '◔',
  rating: '★',
  'broken-link': '◌',
};

interface EmptyStateProps {
  icon: EmptyStateIconId;
  title: string;
  subtitle?: string;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}

export default function EmptyState({ icon, title, subtitle, testID, style }: EmptyStateProps) {
  return (
    <View style={[styles.container, style]} testID={testID}>
      <View style={styles.circle}>{renderIcon(icon)}</View>
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>
  );
}

function renderIcon(icon: EmptyStateIconId) {
  switch (icon) {
    case 'customer':
      return <CustomerIcon color={colors.ink400} size={HERO_ICON_SIZE} />;
    case 'team':
      return <TeamIcon color={colors.ink400} size={HERO_ICON_SIZE} />;
    case 'service':
      return <ServiceIcon color={colors.ink400} size={HERO_ICON_SIZE} />;
    case 'payment':
      return <PaymentIcon color={colors.ink400} size={HERO_ICON_SIZE} />;
    case 'no-data':
      return <NoDataIcon color={colors.ink400} size={HERO_ICON_SIZE} />;
    default:
      return <Text style={styles.glyph}>{GLYPH_BY_ICON[icon]}</Text>;
  }
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  circle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.neutralSurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glyph: {
    fontSize: HERO_ICON_SIZE,
    color: colors.ink400,
  },
  title: {
    fontSize: typography.title.fontSize - 1,
    fontWeight: typography.title.fontWeight,
    color: colors.ink900,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: typography.body.fontSize,
    color: colors.ink600,
    textAlign: 'center',
    paddingHorizontal: spacing.lg,
  },
});
