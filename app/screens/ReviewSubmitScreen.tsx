import { useEffect } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import ConsentCheckbox from '../components/ConsentCheckbox';
import StarRating from '../components/StarRating';
import { formatMonthDayLabel } from '../lib/date';
import { useReviewSubmitStore } from '../store/useReviewSubmitStore';
import { REVIEW_RATING_LABELS } from '../types/review';
import { colors, shadow } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';
import { typography } from '../theme/typography';

// docs/legal/consent-templates.md "7. 리뷰/평점 — 리뷰 작성" 문구 그대로 사용 (변경 시 두 곳 함께 수정)
const REVIEW_CONSENT_TEXT =
  '[필수] 리뷰 공개에 동의합니다 — 수집 목적: 리뷰 등록 및 다른 고객에게 공개, 수집 항목: 별점, 코멘트(작성 시), 이름 일부(마스킹 표시), 보유 기간: 리뷰 삭제 요청 시 또는 예약 기록과 동일 기준(예약 완료 후 [N]년)까지. 동의하지 않으실 경우 리뷰를 등록할 수 없습니다.';

interface ReviewSubmitScreenProps {
  reviewToken: string;
}

export default function ReviewSubmitScreen({ reviewToken }: ReviewSubmitScreenProps) {
  const {
    status,
    prompt,
    result,
    rating,
    comment,
    agreedToPrivacy,
    submitErrorMessage,
    loadPrompt,
    setRating,
    setComment,
    setAgreedToPrivacy,
    submit,
  } = useReviewSubmitStore();

  useEffect(() => {
    loadPrompt(reviewToken);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reviewToken]);

  if (status === 'loading') {
    return (
      <View style={styles.centered} testID="review-submit-loading">
        <ActivityIndicator />
      </View>
    );
  }

  if (status === 'invalid') {
    return (
      <View style={styles.centered} testID="review-submit-invalid">
        <Text style={styles.errorTitle}>유효하지 않은 리뷰 링크예요</Text>
        <Text style={styles.errorSubtitle}>링크가 만료됐거나 이미 사용됐을 수 있어요</Text>
      </View>
    );
  }

  if (status === 'success' && result) {
    return (
      <View style={styles.centered} testID="review-submit-success">
        <View style={styles.successCircle}>
          <Text style={styles.successCheck}>✓</Text>
        </View>
        <Text style={styles.successTitle}>소중한 리뷰 감사해요</Text>
        <Text style={styles.successSubtitle}>{result.shop_name} 사장님께 잘 전달했어요</Text>
      </View>
    );
  }

  if (status === 'already_submitted' && prompt) {
    return (
      <ScrollView contentContainerStyle={styles.content} testID="review-submit-already-submitted">
        <View style={styles.contextCard}>
          <Text style={styles.contextShopName}>{prompt.shop_name}</Text>
          <Text style={styles.contextMeta}>
            {prompt.service_name} · {formatMonthDayLabel(prompt.start_at)} 방문
          </Text>
        </View>

        <Text style={styles.alreadyTitle}>이미 리뷰를 남겨주셨어요</Text>

        <View style={styles.readonlyBlock}>
          <StarRating rating={prompt.rating ?? 0} size={28} testIDPrefix="review-readonly" />
          {prompt.rating ? (
            <Text style={styles.ratingLabel}>{REVIEW_RATING_LABELS[prompt.rating]}</Text>
          ) : null}
          {prompt.comment ? <Text style={styles.readonlyComment}>{prompt.comment}</Text> : null}
        </View>

        <Text style={styles.alreadySubtext}>잘못 남기셨다면 사장님께 문의해주세요.</Text>
      </ScrollView>
    );
  }

  if (!prompt) return null;

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={styles.content} testID="review-submit-form">
        <View style={styles.contextCard}>
          <Text style={styles.contextShopName}>{prompt.shop_name}</Text>
          <Text style={styles.contextMeta}>
            {prompt.service_name} · {formatMonthDayLabel(prompt.start_at)} 방문
          </Text>
        </View>

        <Text style={styles.question}>{prompt.shop_name}, 어떠셨나요?</Text>

        <View style={styles.starInputBlock}>
          <StarRating rating={rating} size={32} onChange={setRating} testIDPrefix="review-input" />
          {rating > 0 ? <Text style={styles.ratingLabel}>{REVIEW_RATING_LABELS[rating]}</Text> : null}
        </View>

        <TextInput
          style={styles.commentInput}
          placeholder="다른 고객에게 도움이 될 만한 경험을 남겨주세요 (선택)"
          value={comment}
          onChangeText={setComment}
          multiline
          numberOfLines={4}
          maxLength={500}
          testID="review-comment-input"
        />

        <Text style={styles.privacyNotice}>
          작성한 리뷰는 이 샵의 다른 고객에게 공개돼요. 작성자 이름은 일부만 표시돼요 (예: 김ㅇㅇ).
        </Text>

        <ConsentCheckbox
          checked={agreedToPrivacy}
          onToggle={() => setAgreedToPrivacy(!agreedToPrivacy)}
          label={REVIEW_CONSENT_TEXT}
          testID="review-privacy-consent-checkbox"
        />

        {submitErrorMessage ? (
          <Text style={styles.errorText} testID="review-submit-error">
            {submitErrorMessage}
          </Text>
        ) : null}

        <Pressable
          style={[
            styles.submitButton,
            (rating < 1 || !agreedToPrivacy || status === 'submitting') && styles.submitButtonDisabled,
          ]}
          onPress={() => submit(reviewToken)}
          disabled={rating < 1 || !agreedToPrivacy || status === 'submitting'}
          testID="review-submit-button"
        >
          {status === 'submitting' ? (
            <ActivityIndicator color={colors.surface} />
          ) : (
            <Text style={styles.submitButtonText}>리뷰 남기기</Text>
          )}
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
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
  content: {
    flexGrow: 1,
    padding: spacing.xxl - 4,
    paddingTop: 64,
    backgroundColor: colors.bg,
    gap: spacing.xs,
  },
  contextCard: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.xs,
    ...shadow.card,
  },
  contextShopName: {
    fontSize: typography.title.fontSize,
    fontWeight: typography.title.fontWeight,
    color: colors.ink900,
  },
  contextMeta: {
    fontSize: typography.caption.fontSize + 1,
    color: colors.ink600,
  },
  question: {
    fontSize: typography.display.fontSize,
    fontWeight: typography.display.fontWeight,
    letterSpacing: typography.display.letterSpacing,
    color: colors.ink900,
    textAlign: 'center',
    marginTop: spacing.xxl,
    marginBottom: spacing.lg,
  },
  starInputBlock: {
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  ratingLabel: {
    fontSize: typography.body.fontSize,
    color: colors.ink600,
  },
  commentInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    fontSize: typography.body.fontSize,
    color: colors.ink900,
    backgroundColor: colors.surface,
    minHeight: 96,
    textAlignVertical: 'top',
  },
  privacyNotice: {
    fontSize: typography.caption.fontSize,
    color: colors.ink400,
    marginTop: spacing.md,
  },
  errorText: {
    color: colors.danger,
    fontSize: typography.caption.fontSize + 1,
    marginTop: spacing.md,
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
  errorTitle: {
    fontSize: typography.title.fontSize,
    fontWeight: typography.title.fontWeight,
    color: colors.ink900,
    textAlign: 'center',
  },
  errorSubtitle: {
    fontSize: typography.body.fontSize,
    color: colors.ink600,
    textAlign: 'center',
  },
  successCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.successTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successCheck: {
    fontSize: typography.display.fontSize + 5,
    color: colors.success,
    fontWeight: '700',
  },
  successTitle: {
    fontSize: typography.title.fontSize,
    fontWeight: typography.title.fontWeight,
    color: colors.ink900,
    textAlign: 'center',
  },
  successSubtitle: {
    fontSize: typography.body.fontSize,
    color: colors.ink600,
    textAlign: 'center',
  },
  alreadyTitle: {
    fontSize: typography.title.fontSize,
    fontWeight: typography.title.fontWeight,
    color: colors.ink900,
    textAlign: 'center',
    marginTop: spacing.xxl,
  },
  readonlyBlock: {
    alignItems: 'center',
    gap: spacing.sm,
    marginTop: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    ...shadow.card,
  },
  readonlyComment: {
    fontSize: typography.body.fontSize,
    color: colors.ink900,
    textAlign: 'center',
  },
  alreadySubtext: {
    fontSize: typography.caption.fontSize + 1,
    color: colors.ink400,
    textAlign: 'center',
    marginTop: spacing.lg,
  },
});
