import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SHOP_CATEGORY_OPTIONS, Shop } from '../types/shop';
import { ShopRole } from '../store/useCurrentShopStore';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { typography } from '../theme/typography';

const CATEGORY_LABEL = Object.fromEntries(SHOP_CATEGORY_OPTIONS.map((option) => [option.value, option.label]));
const APP_VERSION = '1.0.0';

interface SettingsScreenProps {
  shop: Shop;
  role: ShopRole;
  onOpenShopInfo: () => void;
  onOpenStaff: () => void;
  onOpenServices: () => void;
}

export default function SettingsScreen({ shop, role, onOpenShopInfo, onOpenStaff, onOpenServices }: SettingsScreenProps) {
  return (
    <View style={styles.flex}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>설정</Text>
        <Text style={styles.shopName}>{shop.name}</Text>
      </View>

      <View style={styles.body}>
        <SectionLabel label="샵" />
        <SettingsRow
          label="샵 정보"
          subtitle={`${shop.name} · ${CATEGORY_LABEL[shop.category] ?? shop.category}`}
          onPress={onOpenShopInfo}
          testID="settings-row-shop-info"
        />

        {role === 'owner' ? (
          <>
            <SectionLabel label="운영" />
            <SettingsRow label="직원 관리" onPress={onOpenStaff} testID="settings-row-staff" />
            <SettingsRow label="서비스 관리" onPress={onOpenServices} testID="settings-row-services" />
          </>
        ) : null}

        <SectionLabel label="기타" />
        <View style={styles.row} testID="settings-row-version">
          <Text style={styles.rowLabel}>버전 정보</Text>
          <Text style={styles.rowVersion}>{APP_VERSION}</Text>
        </View>
      </View>
    </View>
  );
}

function SectionLabel({ label }: { label: string }) {
  return <Text style={styles.sectionLabel}>{label}</Text>;
}

interface SettingsRowProps {
  label: string;
  subtitle?: string;
  onPress: () => void;
  testID: string;
}

function SettingsRow({ label, subtitle, onPress, testID }: SettingsRowProps) {
  return (
    <Pressable style={styles.row} onPress={onPress} testID={testID}>
      <View style={styles.rowTextGroup}>
        <Text style={styles.rowLabel}>{label}</Text>
        {subtitle ? <Text style={styles.rowSubtitle}>{subtitle}</Text> : null}
      </View>
      <Text style={styles.chevron}>›</Text>
    </Pressable>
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
  headerTitle: {
    fontSize: typography.display.fontSize,
    fontWeight: typography.display.fontWeight,
    letterSpacing: typography.display.letterSpacing,
    color: colors.ink900,
  },
  shopName: {
    fontSize: typography.body.fontSize,
    color: colors.ink600,
  },
  body: {
    paddingHorizontal: spacing.xxl - 4,
  },
  sectionLabel: {
    fontSize: typography.micro.fontSize,
    color: colors.ink400,
    fontWeight: '600',
    marginTop: spacing.lg,
    marginBottom: spacing.xs,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 52,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowTextGroup: {
    gap: 2,
  },
  rowLabel: {
    fontSize: typography.body.fontSize,
    color: colors.ink900,
  },
  rowSubtitle: {
    fontSize: typography.caption.fontSize,
    color: colors.ink600,
  },
  rowVersion: {
    fontSize: typography.caption.fontSize + 1,
    color: colors.ink400,
  },
  chevron: {
    fontSize: typography.title.fontSize,
    color: colors.ink400,
  },
});
