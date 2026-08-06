import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ShopRole } from '../store/useCurrentShopStore';
import { SHOP_CATEGORY_OPTIONS, Shop } from '../types/shop';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';
import { typography } from '../theme/typography';

export type SettingsSubView = 'shopInfo' | 'staff' | 'services' | 'sms' | 'reviews' | 'payments' | 'subscription' | 'dashboard';

interface SettingsScreenProps {
  shop: Shop;
  role: ShopRole;
  onSelect: (view: SettingsSubView) => void;
}

export default function SettingsScreen({ shop, role, onSelect }: SettingsScreenProps) {
  const categoryLabel = SHOP_CATEGORY_OPTIONS.find((option) => option.value === shop.category)?.label ?? shop.category;

  return (
    <View style={styles.flex} testID="settings-screen">
      <View style={styles.header}>
        <Text style={styles.headerTitle}>설정</Text>
        <Text style={styles.shopName}>{shop.name}</Text>
      </View>

      <View style={styles.sectionLabelWrap}>
        <Text style={styles.sectionLabel}>샵</Text>
      </View>
      <SettingsRow
        label="샵 정보"
        subtitle={`${shop.name} · ${categoryLabel}`}
        onPress={() => onSelect('shopInfo')}
        testID="settings-row-shop-info"
      />
      {/* 리뷰는 매출 데이터가 아니고 팀 공유(오너+직원)라 CRM/고객 탭과 동일하게 role 제한 없이 노출한다.
          답글 작성 권한만 ReviewsScreen 내부에서 role로 제한한다. */}
      <SettingsRow label="리뷰 관리" onPress={() => onSelect('reviews')} testID="settings-row-reviews" />

      {role === 'owner' ? (
        <>
          <View style={styles.sectionLabelWrap}>
            <Text style={styles.sectionLabel}>운영</Text>
          </View>
          <SettingsRow label="직원 관리" onPress={() => onSelect('staff')} testID="settings-row-staff" />
          <SettingsRow label="서비스 관리" onPress={() => onSelect('services')} testID="settings-row-services" />
          <SettingsRow label="문자 자동발송 설정" onPress={() => onSelect('sms')} testID="settings-row-sms" />

          <View style={styles.sectionLabelWrap}>
            <Text style={styles.sectionLabel}>매출/정산</Text>
          </View>
          <SettingsRow label="관리자 대시보드" onPress={() => onSelect('dashboard')} testID="settings-row-dashboard" />
          <SettingsRow label="결제 내역" onPress={() => onSelect('payments')} testID="settings-row-payments" />
          <SettingsRow label="구독 관리" onPress={() => onSelect('subscription')} testID="settings-row-subscription" />
        </>
      ) : null}

      <View style={styles.sectionLabelWrap}>
        <Text style={styles.sectionLabel}>기타</Text>
      </View>
      <View style={styles.infoRow} testID="settings-row-version">
        <Text style={styles.infoRowLabel}>버전 정보</Text>
        <Text style={styles.infoRowValue}>1.0.0</Text>
      </View>
    </View>
  );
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
      <View style={styles.rowTextWrap}>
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
  sectionLabelWrap: {
    paddingHorizontal: spacing.xxl - 4,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xs,
  },
  sectionLabel: {
    fontSize: typography.micro.fontSize,
    color: colors.ink400,
    fontWeight: '600',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 52,
    paddingHorizontal: spacing.xxl - 4,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowTextWrap: {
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
  chevron: {
    fontSize: typography.title.fontSize,
    color: colors.ink400,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 52,
    paddingHorizontal: spacing.xxl - 4,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  infoRowLabel: {
    fontSize: typography.body.fontSize,
    color: colors.ink900,
  },
  infoRowValue: {
    fontSize: typography.caption.fontSize + 1,
    color: colors.ink400,
  },
});
