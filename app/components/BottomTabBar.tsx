import { Bell, CalendarDays, Home, Settings, Users } from 'lucide-react-native';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';
import { radius } from '../theme/spacing';
import { typography } from '../theme/typography';

export type TabName = 'home' | 'calendar' | 'customers' | 'notifications' | 'settings';

interface TabDef {
  name: TabName;
  label: string;
  Icon: typeof Home;
}

// docs/design-system.md 5-1절: 홈/캘린더/고객/알림/설정 고정 5개, lucide-react-native 아이콘.
const TABS: TabDef[] = [
  { name: 'home', label: '홈', Icon: Home },
  { name: 'calendar', label: '캘린더', Icon: CalendarDays },
  { name: 'customers', label: '고객', Icon: Users },
  { name: 'notifications', label: '알림', Icon: Bell },
  { name: 'settings', label: '설정', Icon: Settings },
];

interface BottomTabBarProps {
  activeTab: TabName;
  onSelectTab: (tab: TabName) => void;
  unreadNotificationCount: number;
}

export default function BottomTabBar({ activeTab, onSelectTab, unreadNotificationCount }: BottomTabBarProps) {
  return (
    <View style={styles.bar} testID="bottom-tab-bar">
      {TABS.map(({ name, label, Icon }) => {
        const active = activeTab === name;
        const tone = active ? colors.ink900 : colors.ink400;

        return (
          <Pressable key={name} style={styles.tabItem} onPress={() => onSelectTab(name)} testID={`tab-${name}`}>
            {active ? <View style={styles.activeIndicator} /> : null}
            <View style={styles.iconWrap}>
              <Icon size={24} color={tone} strokeWidth={2} />
              {name === 'notifications' && unreadNotificationCount > 0 ? (
                <View style={styles.badge} testID="tab-notifications-badge">
                  <Text style={styles.badgeText}>{unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}</Text>
                </View>
              ) : null}
            </View>
            <Text style={[styles.label, { color: tone }]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingBottom: Platform.OS === 'ios' ? 20 : 8,
  },
  tabItem: {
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
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -8,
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
  label: {
    fontSize: typography.micro.fontSize,
  },
});
