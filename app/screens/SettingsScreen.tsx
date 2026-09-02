import { Pressable, StyleSheet, Text, View } from 'react-native';
import SettingsIconTile, { SettingsIconId } from '../components/SettingsIconTile';
import { ShopRole } from '../store/useCurrentShopStore';
import { SHOP_CATEGORY_OPTIONS, Shop } from '../types/shop';
import { colors } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';
import { typography } from '../theme/typography';

export type SettingsSubView = 'shopInfo' | 'staff' | 'services' | 'sms' | 'reviews' | 'payments' | 'subscription' | 'dashboard';

interface SettingsScreenProps {
  shop: Shop;
  role: ShopRole;
  onSelect: (view: SettingsSubView) => void;
}

export default function SettingsScreen({ shop, role, onSelect }: SettingsScreenProps) {
  const categoryLabel = SHOP_CATEGORY_OPTIONS.find((option) => option.value === shop.category)?.label ?? shop.category;
  const shopInitials = shop.name.trim().slice(0, 2) || '샵';

  return (
    <View style={styles.flex} testID="settings-screen">
      <View style={styles.header}>
        {/* 프로필 카드(신규, outbox/design-settings-icons-2026-08-09.md 5절) — 기존 "설정" 타이틀만
            있던 헤더를 샵 이니셜 아바타 + 샵명 + role 배지로 교체. 원안의 "이메일" 캡션 줄은 이
            앱에 이메일 데이터 자체가 없어(익명 로그인, shops/staff 테이블에 email 컬럼 없음) 제외함
            — docs/status/dev.md에 기록. */}
        <View style={styles.profileCard} testID="settings-profile-card">
          <View style={styles.profileAvatar}>
            <Text style={styles.profileAvatarText}>{shopInitials}</Text>
          </View>
          <Text style={styles.profileShopName} numberOfLines={1}>
            {shop.name}
          </Text>
          <View style={styles.roleBadge}>
            <Text style={styles.roleBadgeText}>{role === 'owner' ? '오너' : '직원'}</Text>
          </View>
        </View>
      </View>

      <View style={styles.sectionLabelWrap}>
        <Text style={styles.sectionLabel}>샵</Text>
      </View>
      <SettingsRow
        iconId="shop-info"
        label="샵 정보"
        subtitle={`${shop.name} · ${categoryLabel}`}
        onPress={() => onSelect('shopInfo')}
        testID="settings-row-shop-info"
      />
      {/* 리뷰는 매출 데이터가 아니고 팀 공유(오너+직원)라 CRM/고객 탭과 동일하게 role 제한 없이 노출한다.
          답글 작성 권한만 ReviewsScreen 내부에서 role로 제한한다. */}
      <SettingsRow iconId="reviews" label="리뷰 관리" onPress={() => onSelect('reviews')} testID="settings-row-reviews" />

      {role === 'owner' ? (
        <>
          <View style={styles.sectionLabelWrap}>
            <Text style={styles.sectionLabel}>운영</Text>
          </View>
          <SettingsRow iconId="staff" label="직원 관리" onPress={() => onSelect('staff')} testID="settings-row-staff" />
          <SettingsRow
            iconId="services"
            label="서비스 관리"
            onPress={() => onSelect('services')}
            testID="settings-row-services"
          />
          <SettingsRow iconId="sms" label="문자 자동발송 설정" onPress={() => onSelect('sms')} testID="settings-row-sms" />

          <View style={styles.sectionLabelWrap}>
            <Text style={styles.sectionLabel}>매출/정산</Text>
          </View>
          <SettingsRow
            iconId="dashboard"
            label="관리자 대시보드"
            onPress={() => onSelect('dashboard')}
            testID="settings-row-dashboard"
          />
          <SettingsRow
            iconId="payments"
            label="결제 내역"
            onPress={() => onSelect('payments')}
            testID="settings-row-payments"
          />
          <SettingsRow
            iconId="subscription"
            label="구독 관리"
            onPress={() => onSelect('subscription')}
            testID="settings-row-subscription"
          />
        </>
      ) : null}

      <View style={styles.sectionLabelWrap}>
        <Text style={styles.sectionLabel}>기타</Text>
      </View>
      <View style={styles.infoRow} testID="settings-row-version">
        <SettingsIconTile id="version" testID="settings-icon-version" />
        <View style={styles.infoRowTextWrap}>
          <Text style={styles.infoRowLabel}>버전 정보</Text>
        </View>
        <Text style={styles.infoRowValue}>1.0.0</Text>
      </View>
    </View>
  );
}

interface SettingsRowProps {
  iconId: SettingsIconId;
  label: string;
  subtitle?: string;
  onPress: () => void;
  testID: string;
}

function SettingsRow({ iconId, label, subtitle, onPress, testID }: SettingsRowProps) {
  return (
    <Pressable style={styles.row} onPress={onPress} testID={testID}>
      <SettingsIconTile id={iconId} testID={`settings-icon-${iconId}`} />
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
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.lg,
  },
  profileAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.ink900,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileAvatarText: {
    color: colors.surface,
    fontSize: typography.label.fontSize,
    fontWeight: '700',
  },
  profileShopName: {
    flex: 1,
    fontSize: typography.title.fontSize,
    fontWeight: typography.title.fontWeight,
    color: colors.ink900,
  },
  roleBadge: {
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    // 2026-08-26 — accent가 더 이상 "주목" 의미를 겸하지 않아 warning으로 교체(theme/colors.ts 참고).
    backgroundColor: colors.warningTint,
  },
  roleBadgeText: {
    fontSize: typography.caption.fontSize,
    fontWeight: '600',
    color: colors.warning,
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
    gap: spacing.md,
    minHeight: 52,
    paddingHorizontal: spacing.xxl - 4,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  rowTextWrap: {
    flex: 1,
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
    gap: spacing.md,
    minHeight: 52,
    paddingHorizontal: spacing.xxl - 4,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  infoRowTextWrap: {
    flex: 1,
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
