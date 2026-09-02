// 아이콘별 서브패스 import(번들 크기 이유는 components/icons.tsx 상단 주석 참고).
import Bell from 'lucide-react-native/icons/bell';
import CalendarDays from 'lucide-react-native/icons/calendar-days';
import Home from 'lucide-react-native/icons/house';
import SettingsIcon from 'lucide-react-native/icons/settings';
import { ComponentType } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { CustomerIcon } from './icons';
import { colors } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';
import { typography } from '../theme/typography';

export type MainTab = 'home' | 'calendar' | 'customers' | 'notifications' | 'settings';

// docs/design-system.md 6절 아이콘 레지스트리(outbox/design-icon-set-2026-08-07.md). 2026-08-10부터
// react-native-svg/lucide-react-native 네이티브 링킹 블로커가 해소돼(Dev Client 네이티브 빌드 성공)
// 텍스트 글리프였던 4개 탭도 레지스트리의 lucide명(home/calendar-days/bell/settings)으로 교체했다.
// "고객" 탭은 그대로 `CustomerIcon`(내부적으로 lucide `user`, 4-1절 — 기존 ☺을 교체) 재사용.
const TABS: { key: MainTab; label: string; Icon: ComponentType<{ color: string; size: number }> | null }[] = [
  { key: 'home', label: '홈', Icon: Home },
  { key: 'calendar', label: '캘린더', Icon: CalendarDays },
  { key: 'customers', label: '고객', Icon: null },
  { key: 'notifications', label: '알림', Icon: Bell },
  { key: 'settings', label: '설정', Icon: SettingsIcon },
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
        // 2026-08-26 — docs/design-system.md 5-1절: 인디케이터를 탭 아이템 상단 바에서 라벨 아래
        // 밑줄로 바꾸면서, 활성 색도 ink900에서 accent(민트)로 바꿨다. accent가 더 이상 "대기" 의미를
        // 겸하지 않고 "확정/브랜드 상시색"이 됐기 때문에(theme/colors.ts accent 주석 참고) 탭 선택
        // 같은 상시 상태에도 절제 없이 쓸 수 있다.
        const tabColor = isActive ? colors.accent : colors.ink400;
        return (
          <Pressable
            key={tab.key}
            style={styles.item}
            onPress={() => onChange(tab.key)}
            testID={`bottom-tab-${tab.key}`}
          >
            <View style={styles.iconWrap}>
              {tab.Icon === null ? (
                <CustomerIcon color={tabColor} size={20} />
              ) : (
                <tab.Icon color={tabColor} size={20} />
              )}
              {tab.key === 'notifications' && unreadNotificationCount > 0 ? (
                <View style={styles.badge} testID="bottom-tab-notifications-badge">
                  <Text style={styles.badgeText}>{unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}</Text>
                </View>
              ) : null}
            </View>
            <Text style={[styles.label, isActive && styles.labelActive]}>{tab.label}</Text>
            <View style={[styles.underline, isActive && styles.underlineActive]} />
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
    paddingTop: spacing.sm,
    paddingBottom: Platform.OS === 'ios' ? spacing.xl : 0,
  },
  item: {
    flex: 1,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  iconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: typography.micro.fontSize,
    fontFamily: typography.micro.fontFamily,
    color: colors.ink400,
  },
  labelActive: {
    color: colors.accent,
    fontFamily: typography.label.fontFamily,
    fontWeight: '700',
  },
  // 비활성 상태에도 같은 크기의 투명 밑줄을 그려 활성/비활성 전환 시 레이아웃이 흔들리지 않게 한다.
  underline: {
    width: 20,
    height: 2,
    borderRadius: radius.sm,
    backgroundColor: 'transparent',
  },
  underlineActive: {
    width: 24,
    height: 3,
    borderRadius: radius.sm,
    backgroundColor: colors.accent,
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
    fontSize: 11,
    fontWeight: '700',
    color: colors.surface,
  },
});
