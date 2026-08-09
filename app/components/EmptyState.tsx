// 공용 빈 상태 컴포넌트 — docs/design-system.md 4-9절·4-9-1절, outbox/design-icon-set-2026-08-07.md 5·6절,
// outbox/design-emptystate-upgrade-2026-08-09.md.
// 모드 B(기본, size='sm'): neutralSurface 배경 72px 원 + 28px ink.400 아이콘 + 타이틀 + 서브텍스트.
// size='lg': 72px 원 대신 140×140 대형 일러스트(3절) + 선택적 CTA 버튼(4곳 전용 — 홈/캘린더 "오늘
// 예약 없음", 고객 관리, 알림함).
// 아이콘 색은 항상 중립(ink.400)으로 통일 — accent/상태색을 빈 상태에 쓰지 않는다(3절, ReviewsScreen 색 보정 참고).
import type { ComponentType } from 'react';
import { Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { CalendarEmptyIllustration, CustomersEmptyIllustration, NotificationsEmptyIllustration } from './emptyIllustrations';
import { CustomerIcon, NoDataIcon, PaymentIcon, ServiceIcon, TeamIcon } from './icons';
import { colors } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';
import { typography } from '../theme/typography';

const HERO_ICON_SIZE = 28;
const LARGE_ILLUSTRATION_SIZE = 148; // 화면 가로폭 375px 기준 40~50%(2-1절)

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

// size='lg' 대형 일러스트가 정의된 아이콘 id만(2절 표 — calendar/customer/notification 3케이스,
// 4개 호출부). 나머지 id로 size='lg'를 넘기면(범위 밖 사용) sm과 동일하게 소형 원+아이콘으로 대체 렌더링한다.
const LARGE_ILLUSTRATION_BY_ICON: Partial<Record<EmptyStateIconId, ComponentType<{ size?: number }>>> = {
  calendar: CalendarEmptyIllustration,
  customer: CustomersEmptyIllustration,
  notification: NotificationsEmptyIllustration,
};

interface EmptyStateProps {
  icon: EmptyStateIconId;
  title: string;
  subtitle?: string;
  size?: 'sm' | 'lg';
  ctaLabel?: string;
  onCtaPress?: () => void;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}

export default function EmptyState({
  icon,
  title,
  subtitle,
  size = 'sm',
  ctaLabel,
  onCtaPress,
  testID,
  style,
}: EmptyStateProps) {
  const Illustration = size === 'lg' ? LARGE_ILLUSTRATION_BY_ICON[icon] : undefined;
  const showCta = Boolean(ctaLabel && onCtaPress);

  return (
    <View style={[styles.container, style]} testID={testID}>
      {Illustration ? (
        <Illustration size={LARGE_ILLUSTRATION_SIZE} />
      ) : (
        <View style={styles.circle}>{renderIcon(icon)}</View>
      )}
      <Text style={[styles.title, size === 'lg' && styles.titleLarge]}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      {showCta ? (
        <Pressable style={styles.ctaButton} onPress={onCtaPress} testID={testID ? `${testID}-cta` : undefined}>
          <Text style={styles.ctaButtonText}>{ctaLabel}</Text>
        </Pressable>
      ) : null}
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
  // size='lg'는 일러스트-타이틀 간격을 소형보다 조금 넓힌다(2-1절) — container의 gap이 이미
  // sm 간격(spacing.sm)을 담당하므로 타이틀 쪽에 marginTop을 얹어 보정한다.
  titleLarge: {
    marginTop: spacing.lg - spacing.sm,
  },
  subtitle: {
    fontSize: typography.body.fontSize,
    color: colors.ink600,
    textAlign: 'center',
    paddingHorizontal: spacing.lg,
  },
  ctaButton: {
    marginTop: spacing.lg - spacing.sm,
    backgroundColor: colors.ink900,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    minHeight: 44,
    justifyContent: 'center',
  },
  ctaButtonText: {
    color: colors.surface,
    fontSize: typography.label.fontSize + 1,
    fontWeight: typography.label.fontWeight,
  },
});
