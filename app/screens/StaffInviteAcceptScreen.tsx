import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import ConsentCheckbox from '../components/ConsentCheckbox';
import { useStaffInviteAcceptStore } from '../store/useStaffInviteAcceptStore';
import { colors } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';
import { typography } from '../theme/typography';

// docs/legal/consent-templates.md 4절 문구 그대로 사용 (초안 — 정식 법무 검토 전까지는 확정본이 아님).
const PRIVACY_CONSENT_TEXT =
  '[필수] 개인정보 수집·이용에 동의합니다 — 수집 목적: 직원 계정 생성 및 팀 예약 캘린더 운영, 수집 항목: 이름, 연락처, 보유 기간: 계정 해제(퇴사) 시까지. 동의하지 않으실 경우 직원 계정을 활성화할 수 없습니다.';

interface StaffInviteAcceptScreenProps {
  inviteCode: string;
  onAccepted: () => void;
}

export default function StaffInviteAcceptScreen({ inviteCode, onAccepted }: StaffInviteAcceptScreenProps) {
  const { agreedToPrivacy, status, errorMessage, result, setAgreedToPrivacy, acceptInvite } =
    useStaffInviteAcceptStore();

  if (status === 'success' && result) {
    return (
      <View style={styles.centered} testID="staff-invite-success">
        <Text style={styles.successTitle}>{result.shop_name} 팀에 합류했어요</Text>
        <Text style={styles.successBody}>
          {result.staff_name}님, 이제 팀 예약 캘린더에서 담당 예약을 확인하고 등록할 수 있어요.
        </Text>
        <Pressable style={styles.submitButton} onPress={onAccepted} testID="staff-invite-continue">
          <Text style={styles.submitButtonText}>예약 캘린더로 이동</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.title}>직원 초대 수락</Text>
      <Text style={styles.body}>초대 코드로 팀에 합류합니다. 아래 내용에 동의하면 계정이 활성화됩니다.</Text>

      <ConsentCheckbox
        checked={agreedToPrivacy}
        onToggle={() => setAgreedToPrivacy(!agreedToPrivacy)}
        label={PRIVACY_CONSENT_TEXT}
        testID="staff-invite-consent-checkbox"
      />

      {errorMessage ? (
        <Text style={styles.errorText} testID="staff-invite-error">
          {errorMessage}
        </Text>
      ) : null}

      <Pressable
        style={[styles.submitButton, status === 'submitting' && styles.submitButtonDisabled]}
        onPress={() => acceptInvite(inviteCode)}
        disabled={status === 'submitting'}
        testID="staff-invite-accept-button"
      >
        {status === 'submitting' ? (
          <ActivityIndicator color={colors.surface} />
        ) : (
          <Text style={styles.submitButtonText}>수락하고 합류하기</Text>
        )}
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    padding: spacing.xxl - 4,
    paddingTop: 80,
    backgroundColor: colors.bg,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xxl,
    gap: spacing.md,
    backgroundColor: colors.bg,
  },
  title: {
    fontSize: typography.display.fontSize,
    fontWeight: typography.display.fontWeight,
    letterSpacing: typography.display.letterSpacing,
    color: colors.ink900,
    marginBottom: spacing.sm,
  },
  body: {
    fontSize: typography.body.fontSize,
    color: colors.ink600,
  },
  successTitle: {
    fontSize: typography.title.fontSize,
    fontWeight: typography.title.fontWeight,
    color: colors.ink900,
    textAlign: 'center',
  },
  successBody: {
    fontSize: typography.body.fontSize,
    color: colors.ink600,
    textAlign: 'center',
  },
  errorText: {
    color: colors.danger,
    fontSize: typography.caption.fontSize + 1,
    marginTop: spacing.lg,
  },
  submitButton: {
    marginTop: spacing.xl,
    backgroundColor: colors.ink900,
    borderRadius: radius.lg,
    paddingVertical: spacing.md + 2,
    paddingHorizontal: spacing.xl,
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
