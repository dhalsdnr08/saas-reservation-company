import { useEffect } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import ConsentCheckbox from '../components/ConsentCheckbox';
import { renderSmsTemplatePreview, SMS_TEMPLATE_LONG_THRESHOLD, SMS_TEMPLATE_VARIABLES } from '../lib/smsTemplate';
import { useSmsSettingsStore } from '../store/useSmsSettingsStore';
import { REMINDER_TIMING_ITEMS, STATUS_MESSAGE_ITEMS } from '../types/smsSettings';
import { Shop } from '../types/shop';
import { colors, shadow } from '../theme/colors';
import { spacing, radius, touchHitSlop } from '../theme/spacing';
import { typography } from '../theme/typography';

interface SmsSettingsScreenProps {
  shop: Shop;
  onBack: () => void;
}

export default function SmsSettingsScreen({ shop, onBack }: SmsSettingsScreenProps) {
  const { form, loadStatus, loadErrorMessage, saveStatus, saveErrorMessage, expandedKey, load, setExpandedKey, setField, save } =
    useSmsSettingsStore();

  useEffect(() => {
    load(shop.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shop.id]);

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.header}>
        <Pressable onPress={onBack} testID="sms-settings-back" hitSlop={12}>
          <Text style={styles.backButtonText}>‹ 설정</Text>
        </Pressable>
        <Text style={styles.headerTitle}>문자 자동발송 설정</Text>
        <Text style={styles.shopName}>{shop.name}</Text>
      </View>

      {loadStatus === 'loading' ? (
        <ActivityIndicator style={styles.centeredLoading} testID="sms-settings-loading" />
      ) : loadStatus === 'error' ? (
        <View style={styles.centeredError}>
          <Text style={styles.errorText} testID="sms-settings-load-error">
            {loadErrorMessage}
          </Text>
          <Pressable style={styles.retryButton} onPress={() => load(shop.id)} testID="sms-settings-retry">
            <Text style={styles.retryButtonText}>다시 시도</Text>
          </Pressable>
        </View>
      ) : form ? (
        <>
          <ScrollView contentContainerStyle={styles.content}>
            <Text style={styles.sectionTitle}>예약 리마인드</Text>
            <Text style={styles.sectionSubtitle}>확정된 예약에 대해 정해진 시점에 안내 문구를 자동 발송해요.</Text>
            {REMINDER_TIMING_ITEMS.map((item) => (
              <TemplateRow
                key={item.key}
                itemKey={item.key}
                label={item.label}
                enabled={form[item.enabledField] as boolean}
                template={form[item.templateField] as string}
                expanded={expandedKey === item.key}
                onToggleEnabled={(value) => setField(item.enabledField, value)}
                onToggleExpanded={() => setExpandedKey(item.key)}
                onChangeTemplate={(text) => setField(item.templateField, text)}
              />
            ))}

            <Text style={styles.sectionTitle}>예약 상태 알림</Text>
            <Text style={styles.sectionSubtitle}>예약이 확정/변경/취소될 때 고객에게 보낼 문구예요.</Text>
            {STATUS_MESSAGE_ITEMS.map((item) => (
              <TemplateRow
                key={item.key}
                itemKey={item.key}
                label={item.label}
                enabled={form[item.enabledField] as boolean}
                template={form[item.templateField] as string}
                expanded={expandedKey === item.key}
                onToggleEnabled={(value) => setField(item.enabledField, value)}
                onToggleExpanded={() => setExpandedKey(item.key)}
                onChangeTemplate={(text) => setField(item.templateField, text)}
              />
            ))}

            <Text style={styles.sectionTitle}>발신자 정보</Text>
            <Text style={styles.sectionSubtitle}>
              카카오 알림톡/SMS 발송 시 표시될 발신자 정보예요. 실제 채널 연동은 추후 제공돼요.
            </Text>
            <Text style={styles.label}>발신자 표시명</Text>
            <TextInput
              style={styles.input}
              placeholder="예) OO샵"
              value={form.senderName}
              onChangeText={(text) => setField('senderName', text)}
              testID="sms-sender-name-input"
            />
            <Text style={styles.label}>발신자 연락처</Text>
            <TextInput
              style={styles.input}
              placeholder="010-0000-0000"
              value={form.senderPhone}
              onChangeText={(text) => setField('senderPhone', text)}
              keyboardType="phone-pad"
              testID="sms-sender-phone-input"
            />
            <ConsentCheckbox
              checked={form.senderConsentChecked}
              onToggle={() => setField('senderConsentChecked', !form.senderConsentChecked)}
              label="[필수] 발신자 개인정보 수집·이용에 동의합니다 — 수집 목적: 문자 자동발송 채널 연동, 수집 항목: 발신자 표시명·연락처, 보유 기간: 채널 연동 해제 시까지. 발신자 연락처를 저장하려면 동의가 필요합니다."
              testID="sms-sender-consent-checkbox"
            />

            {saveErrorMessage ? (
              <Text style={styles.errorText} testID="sms-settings-save-error">
                {saveErrorMessage}
              </Text>
            ) : null}
          </ScrollView>

          <View style={styles.footer}>
            <Pressable
              style={[styles.saveButton, saveStatus === 'submitting' && styles.saveButtonDisabled]}
              onPress={() => save(shop.id)}
              disabled={saveStatus === 'submitting'}
              testID="sms-settings-save"
            >
              {saveStatus === 'submitting' ? (
                <ActivityIndicator color={colors.surface} />
              ) : (
                <Text style={styles.saveButtonText}>저장</Text>
              )}
            </Pressable>
          </View>
        </>
      ) : null}
    </KeyboardAvoidingView>
  );
}

interface TemplateRowProps {
  itemKey: string;
  label: string;
  enabled: boolean;
  template: string;
  expanded: boolean;
  onToggleEnabled: (value: boolean) => void;
  onToggleExpanded: () => void;
  onChangeTemplate: (text: string) => void;
}

function TemplateRow({
  itemKey,
  label,
  enabled,
  template,
  expanded,
  onToggleEnabled,
  onToggleExpanded,
  onChangeTemplate,
}: TemplateRowProps) {
  const isLong = template.length > SMS_TEMPLATE_LONG_THRESHOLD;

  return (
    <View style={styles.row} testID={`sms-template-row-${itemKey}`}>
      <Pressable style={styles.rowHeader} onPress={onToggleExpanded} testID={`sms-template-toggle-${itemKey}`}>
        <Text style={styles.rowLabel}>{label}</Text>
        <Switch
          value={enabled}
          onValueChange={onToggleEnabled}
          trackColor={{ false: colors.border, true: colors.ink900 }}
          thumbColor={colors.surface}
          testID={`sms-template-switch-${itemKey}`}
        />
      </Pressable>

      {expanded ? (
        <View style={styles.editor}>
          <TextInput
            style={styles.templateInput}
            value={template}
            onChangeText={onChangeTemplate}
            multiline
            placeholder="문구를 입력해주세요"
            testID={`sms-template-input-${itemKey}`}
          />
          <Text style={[styles.charCount, isLong && styles.charCountLong]} testID={`sms-template-char-count-${itemKey}`}>
            {template.length}자
          </Text>

          <View style={styles.variableChipRow}>
            {SMS_TEMPLATE_VARIABLES.map((variable) => (
              <Pressable
                key={variable}
                style={styles.variableChip}
                onPress={() => onChangeTemplate(`${template}${variable}`)}
                hitSlop={touchHitSlop}
                testID={`sms-template-variable-${itemKey}-${variable}`}
              >
                <Text style={styles.variableChipText}>{variable}</Text>
              </Pressable>
            ))}
          </View>

          <View style={styles.previewCard}>
            <Text style={styles.previewLabel}>미리보기</Text>
            <Text style={styles.previewText} testID={`sms-template-preview-${itemKey}`}>
              {renderSmsTemplatePreview(template)}
            </Text>
          </View>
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
  centeredLoading: {
    marginTop: spacing.xxl + 4,
  },
  centeredError: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.xxl,
  },
  content: {
    paddingHorizontal: spacing.xxl - 4,
    paddingBottom: spacing.xxl,
    gap: spacing.xs,
  },
  sectionTitle: {
    fontSize: typography.title.fontSize,
    fontWeight: typography.title.fontWeight,
    color: colors.ink900,
    marginTop: spacing.xl,
  },
  sectionSubtitle: {
    fontSize: typography.caption.fontSize + 1,
    color: colors.ink600,
    marginBottom: spacing.sm,
  },
  row: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    marginBottom: spacing.md,
    overflow: 'hidden',
    ...shadow.card,
  },
  rowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.lg - 2,
    minHeight: 44,
  },
  rowLabel: {
    fontSize: typography.body.fontSize,
    fontWeight: '600',
    color: colors.ink900,
  },
  editor: {
    padding: spacing.lg - 2,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: spacing.xs,
  },
  templateInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    fontSize: typography.body.fontSize,
    color: colors.ink900,
    backgroundColor: colors.bg,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  charCount: {
    fontSize: typography.caption.fontSize,
    color: colors.ink400,
    textAlign: 'right',
  },
  charCountLong: {
    color: colors.ink600,
  },
  variableChipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm - 2,
    marginTop: spacing.xs,
  },
  variableChip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    backgroundColor: colors.neutralSurface,
  },
  variableChipText: {
    fontSize: typography.caption.fontSize + 1,
    color: colors.ink600,
    fontWeight: '600',
  },
  previewCard: {
    marginTop: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.neutralSurface,
    gap: 2,
  },
  previewLabel: {
    fontSize: typography.micro.fontSize,
    color: colors.ink600,
  },
  previewText: {
    fontSize: typography.body.fontSize,
    color: colors.ink900,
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
  },
  retryButton: {
    borderWidth: 1,
    borderColor: colors.ink400,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    minHeight: 44,
    justifyContent: 'center',
  },
  retryButtonText: {
    fontSize: typography.label.fontSize + 1,
    fontWeight: typography.label.fontWeight,
    color: colors.ink900,
  },
  footer: {
    padding: spacing.xxl - 4,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.bg,
  },
  saveButton: {
    backgroundColor: colors.ink900,
    borderRadius: radius.lg,
    paddingVertical: spacing.md + 2,
    alignItems: 'center',
    minHeight: 44,
    justifyContent: 'center',
  },
  saveButtonDisabled: {
    backgroundColor: colors.border,
  },
  saveButtonText: {
    color: colors.surface,
    fontSize: typography.label.fontSize + 1,
    fontWeight: typography.label.fontWeight,
  },
});
