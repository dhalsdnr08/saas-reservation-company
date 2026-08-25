import { useEffect } from 'react';
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';
import { buildStaffInviteLink } from '../lib/route';
import { useStaffManagementStore } from '../store/useStaffManagementStore';
import { STAFF_STATUS_OPTIONS, Staff } from '../types/staff';
import { Shop } from '../types/shop';
import { colors, shadow } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';
import { typography } from '../theme/typography';

const STATUS_LABEL: Record<Staff['status'], string> = Object.fromEntries(
  STAFF_STATUS_OPTIONS.map((option) => [option.value, option.label])
) as Record<Staff['status'], string>;

interface StaffManagementScreenProps {
  shop: Shop;
  onBack: () => void;
}

export default function StaffManagementScreen({ shop, onBack }: StaffManagementScreenProps) {
  const {
    staff,
    listStatus,
    listErrorMessage,
    formVisible,
    form,
    formStatus,
    formErrorMessage,
    actionPendingId,
    fetchStaff,
    toggleForm,
    setFormField,
    inviteStaff,
    revokeStaff,
  } = useStaffManagementStore();

  useEffect(() => {
    fetchStaff(shop.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shop.id]);

  return (
    <View style={styles.flex}>
      <View style={styles.header}>
        <Pressable onPress={onBack} testID="staff-management-back" hitSlop={12}>
          <Text style={styles.backButtonText}>‹ 설정</Text>
        </Pressable>
        <Text style={styles.headerTitle}>직원 관리</Text>
        <Text style={styles.shopName}>{shop.name}</Text>
      </View>

      {listStatus === 'loading' ? (
        <ActivityIndicator style={styles.listLoading} />
      ) : listStatus === 'error' ? (
        <Text style={styles.errorText} testID="staff-list-error">
          {listErrorMessage}
        </Text>
      ) : staff.length === 0 ? (
        <EmptyState icon="team" title="아직 초대한 직원이 없습니다" testID="staff-list-empty" style={styles.emptyState} />
      ) : (
        <FlatList
          testID="staff-list"
          data={staff}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <StaffRow
              staffMember={item}
              isPending={actionPendingId === item.id}
              onRevoke={() => revokeStaff(shop.id, item.id)}
            />
          )}
        />
      )}

      <Pressable style={styles.addButton} onPress={toggleForm} testID="toggle-invite-staff">
        <Text style={styles.addButtonText}>{formVisible ? '닫기' : '+ 직원 초대'}</Text>
      </Pressable>

      {formVisible ? (
        <ScrollView style={styles.form} contentContainerStyle={styles.formContent}>
          <Text style={styles.proxyNotice} testID="staff-invite-proxy-notice">
            여기 입력하는 이름·연락처는 직원 본인의 개인정보입니다. 초대 링크를 받은 직원이 직접 동의해야 하며,
            여기서는 초대만 발송합니다.
          </Text>

          <Text style={styles.label}>직원 이름 *</Text>
          <TextInput
            style={styles.input}
            placeholder="예) 김민지"
            value={form.name}
            onChangeText={(text) => setFormField('name', text)}
            testID="staff-name-input"
          />

          <Text style={styles.label}>연락처</Text>
          <TextInput
            style={styles.input}
            placeholder="010-0000-0000"
            value={form.phone}
            onChangeText={(text) => setFormField('phone', text)}
            keyboardType="phone-pad"
            testID="staff-phone-input"
          />

          {formErrorMessage ? (
            <Text style={styles.errorText} testID="staff-form-error">
              {formErrorMessage}
            </Text>
          ) : null}

          <Pressable
            style={[styles.submitButton, formStatus === 'submitting' && styles.submitButtonDisabled]}
            onPress={() => inviteStaff(shop.id)}
            disabled={formStatus === 'submitting'}
            testID="submit-staff-invite"
          >
            {formStatus === 'submitting' ? (
              <ActivityIndicator color={colors.surface} />
            ) : (
              <Text style={styles.submitButtonText}>초대 발송</Text>
            )}
          </Pressable>
        </ScrollView>
      ) : null}
    </View>
  );
}

interface StaffRowProps {
  staffMember: Staff;
  isPending: boolean;
  onRevoke: () => void;
}

function StaffRow({ staffMember, isPending, onRevoke }: StaffRowProps) {
  const inviteLink = staffMember.status === 'invited' ? buildStaffInviteLink(staffMember.invite_code) : null;
  const canRevoke = staffMember.status !== 'revoked';

  return (
    <View style={styles.row} testID={`staff-row-${staffMember.id}`}>
      <View style={styles.rowHeader}>
        <Text style={styles.rowName}>{staffMember.name}</Text>
        <StatusBadge status={staffMember.status} label={STATUS_LABEL[staffMember.status]} />
      </View>
      {staffMember.phone ? <Text style={styles.rowPhone}>{staffMember.phone}</Text> : null}

      {staffMember.status === 'invited' ? (
        <View style={styles.inviteBox} testID={`staff-invite-code-${staffMember.id}`}>
          <Text style={styles.inviteLabel}>초대 코드</Text>
          <Text selectable style={styles.inviteCode}>
            {staffMember.invite_code}
          </Text>
          {inviteLink ? (
            <Text selectable style={styles.inviteLink} testID={`staff-invite-link-${staffMember.id}`}>
              {inviteLink}
            </Text>
          ) : null}
        </View>
      ) : null}

      {canRevoke ? (
        <View style={styles.rowActions}>
          <Pressable
            style={styles.rowActionButton}
            onPress={onRevoke}
            disabled={isPending}
            testID={`revoke-staff-${staffMember.id}`}
          >
            {isPending ? <ActivityIndicator size="small" /> : <Text style={styles.rowActionText}>초대 해제</Text>}
          </Pressable>
        </View>
      ) : null}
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
  shopName: {
    fontSize: typography.body.fontSize,
    color: colors.ink600,
  },
  listLoading: {
    marginTop: spacing.xxl - 4,
  },
  emptyState: {
    marginTop: spacing.xxl + 4,
    paddingHorizontal: spacing.xxl,
  },
  listContent: {
    paddingHorizontal: spacing.xxl - 4,
    paddingBottom: spacing.lg,
    gap: spacing.md,
  },
  row: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.lg - 2,
    marginBottom: spacing.md,
    gap: spacing.xs,
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  rowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowName: {
    fontSize: typography.body.fontSize,
    fontWeight: '700',
    color: colors.ink900,
  },
  rowPhone: {
    fontSize: typography.caption.fontSize + 1,
    color: colors.ink600,
  },
  inviteBox: {
    marginTop: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.accentTint,
    gap: 2,
  },
  inviteLabel: {
    fontSize: typography.micro.fontSize,
    color: colors.ink600,
  },
  inviteCode: {
    fontSize: typography.body.fontSize,
    fontWeight: '700',
    color: colors.ink900,
  },
  inviteLink: {
    fontSize: typography.micro.fontSize,
    color: colors.ink600,
  },
  rowActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm + 2,
  },
  rowActionButton: {
    borderWidth: 1,
    borderColor: colors.ink400,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg - 2,
    paddingVertical: spacing.sm - 2,
    minHeight: 44,
    justifyContent: 'center',
  },
  rowActionText: {
    fontSize: typography.caption.fontSize + 1,
    fontWeight: '600',
    color: colors.ink400,
  },
  addButton: {
    marginHorizontal: spacing.xxl - 4,
    marginBottom: spacing.md,
    backgroundColor: colors.ink900,
    borderRadius: radius.lg,
    paddingVertical: spacing.md + 2,
    alignItems: 'center',
    minHeight: 44,
    justifyContent: 'center',
  },
  addButtonText: {
    color: colors.surface,
    fontSize: typography.label.fontSize + 1,
    fontWeight: typography.label.fontWeight,
  },
  form: {
    maxHeight: 420,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  formContent: {
    padding: spacing.xxl - 4,
    gap: spacing.xs,
    backgroundColor: colors.bg,
  },
  proxyNotice: {
    fontSize: typography.micro.fontSize,
    // 2026-08-26 — accent가 더 이상 "주목" 의미를 겸하지 않아 warning으로 교체(theme/colors.ts 참고).
    color: colors.warning,
    marginBottom: spacing.sm,
  },
  label: {
    fontSize: typography.label.fontSize,
    fontWeight: typography.label.fontWeight,
    color: colors.ink900,
    marginTop: spacing.md,
    marginBottom: spacing.sm - 2,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    fontSize: typography.body.fontSize,
    color: colors.ink900,
    backgroundColor: colors.surface,
  },
  errorText: {
    color: colors.danger,
    fontSize: typography.caption.fontSize + 1,
    marginTop: spacing.lg,
    marginHorizontal: spacing.xxl - 4,
  },
  submitButton: {
    marginTop: spacing.xl,
    backgroundColor: colors.ink900,
    borderRadius: radius.lg,
    paddingVertical: spacing.md + 2,
    alignItems: 'center',
    minHeight: 44,
    justifyContent: 'center',
  },
  submitButtonDisabled: {
    backgroundColor: colors.border,
  },
  submitButtonText: {
    color: colors.surface,
    fontSize: typography.label.fontSize + 1,
    fontWeight: typography.label.fontWeight,
  },
});
