import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { typography } from '../theme/typography';

interface SmsSettingsScreenProps {
  onBack: () => void;
}

// 백로그 10번(문자 자동발송)의 UI는 outbox/design-ia-navigation-2026-07-31.md 6절에 상세 설계가
// 되어 있지만, 실제 저장에는 새 테이블(sms_notification_settings)이 필요해 이번 백로그 8번(하단 탭
// 내비게이션) 범위 밖이다. 설정 메뉴 진입점만 미리 연결해두고, 화면 자체는 백로그 10번 착수 시 채운다.
export default function SmsSettingsScreen({ onBack }: SmsSettingsScreenProps) {
  return (
    <View style={styles.flex} testID="sms-settings-screen">
      <View style={styles.header}>
        <Pressable onPress={onBack} testID="sms-settings-back" hitSlop={12}>
          <Text style={styles.backButtonText}>‹ 설정</Text>
        </Pressable>
        <Text style={styles.headerTitle}>문자 자동발송 설정</Text>
      </View>
      <View style={styles.centered}>
        <Text style={styles.comingSoonText}>준비 중이에요</Text>
        <Text style={styles.comingSoonSubtitle}>예약 전 문자 자동발송 기능은 곧 제공될 예정이에요.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  header: {
    paddingTop: 64,
    paddingHorizontal: spacing.xxl - 4,
    paddingBottom: spacing.md,
    gap: spacing.xs,
  },
  backButtonText: {
    fontSize: typography.caption.fontSize + 1,
    color: colors.ink600,
  },
  headerTitle: {
    fontSize: typography.display.fontSize,
    fontWeight: typography.display.fontWeight,
    letterSpacing: typography.display.letterSpacing,
    color: colors.ink900,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.xxl,
  },
  comingSoonText: {
    fontSize: typography.title.fontSize,
    fontWeight: '700',
    color: colors.ink900,
  },
  comingSoonSubtitle: {
    fontSize: typography.body.fontSize,
    color: colors.ink600,
    textAlign: 'center',
  },
});
