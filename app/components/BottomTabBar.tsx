import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';
import { typography } from '../theme/typography';

export type MainTab = 'home' | 'calendar' | 'customers' | 'notifications' | 'settings';

// outbox/design-ia-navigation-2026-07-31.md 1절: lucide-react-native 아이콘을 제안했지만, 이 프로젝트는
// 아직 react-native-svg/아이콘 라이브러리 의존성이 없고(네이티브 빌드 검증 불가) 웹 export로만 검증 가능한
// 개발 샌드박스 환경이라 이번 사이클에서는 신규 네이티브 의존성 추가를 피하고 텍스트 라벨(이모지)로 대체함
// — 디자인 검토 필요(inbox/design-request-2026-08-02.md 참고).
const TABS: { key: MainTab; label: string; icon: string }[] = [
  { key: 'home', label: '홈', icon: '⌂' },
  { key: 'calendar', label: '캘린더', icon: '▦' },
  { key: 'customers', label: '고객', icon: '☺' },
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
              <Text style={[styles.icon, isActive && styles.iconActive]}>{tab.icon}</Text>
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
