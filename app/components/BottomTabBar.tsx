import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { CustomerIcon } from './icons';
import { colors } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';
import { typography } from '../theme/typography';

export type MainTab = 'home' | 'calendar' | 'customers' | 'notifications' | 'settings';

// docs/design-system.md 6절 아이콘 레지스트리(outbox/design-icon-set-2026-08-07.md). 이 프로젝트는 아직
// react-native-svg/lucide-react-native 네이티브 링킹 블로커가 있어(6절), 대부분은 텍스트 글리프를 그대로
// 정식 채택하고 "고객" 탭만 신규 View 도형(CustomerIcon, 4-1절 — 기존 ☺을 교체, 2026-08-03 리뷰 권고 반영)을 쓴다.
const TABS: { key: MainTab; label: string; icon: string | null }[] = [
  { key: 'home', label: '홈', icon: '⌂' },
  { key: 'calendar', label: '캘린더', icon: '▦' },
  { key: 'customers', label: '고객', icon: null },
  { key: 'notifications', label: '알림', icon: '◔' },
  { key: 'settings', label: '설정', icon: '⚙' },
];

interface BottomTabBarProps {
  active: MainTab;
  onChange: (tab: MainTab) => void;
  unreadNotificationCount: number;
}

export default function BottomTabBar({ active, onChange, unreadNotificationCount }: BottomTabBarProps) {
  return (
    <View style={styles.bar} testID="bottom-tab-bar">
      {TABS.map((tab) => {
        const isActive = tab.key === active;
        return (
          <Pressable
            key={tab.key}
            style={styles.item}
            onPress={() => onChange(tab.key)}
            testID={`bottom-tab-${tab.key}`}
          >
            {isActive ? <View style={styles.activeIndicator} /> : null}
            <View style={styles.iconWrap}>
              {tab.icon === null ? (
                <CustomerIcon color={isActive ? colors.ink900 : colors.ink400} size={20} />
              ) : (
                <Text style={[styles.icon, isActive && styles.iconActive]}>{tab.icon}</Text>
              )}
              {tab.key === 'notifications' && unreadNotificationCount > 0 ? (
                <View style={styles.badge} testID="bottom-tab-notifications-badge">
                  <Text style={styles.badgeText}>{unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}</Text>
                </View>
              ) : null}
            </View>
            <Text style={[styles.label, isActive && styles.labelActive]}>{tab.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.surface,
    paddingBottom: Platform.OS === 'ios' ? spacing.xl : 0,
  },
  item: {
    flex: 1,
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
  },
  activeIndicator: {
    position: 'absolute',
    top: 0,
    width: 28,
    height: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
  },
  iconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    fontSize: 20,
    color: colors.ink400,
  },
  iconActive: {
    color: colors.ink900,
  },
  label: {
    fontSize: typography.micro.fontSize,
    color: colors.ink400,
  },
  labelActive: {
    color: colors.ink900,
    fontWeight: '600',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -10,
    minWidth: 16,
    height: 16,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: {
    fontSize: 9,
    fontWeight: '700',
    color: colors.surface,
  },
});
