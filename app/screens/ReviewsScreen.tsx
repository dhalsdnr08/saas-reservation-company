import { useEffect, useMemo } from 'react';
import { ActivityIndicator, FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import StarRating from '../components/StarRating';
import { formatMonthDayLabel } from '../lib/date';
import { ShopRole } from '../store/useCurrentShopStore';
import { useReviewsStore } from '../store/useReviewsStore';
import { maskCustomerName, ReviewListItem, REVIEW_SORT_OPTIONS, ReviewSortOption } from '../types/review';
import { Shop } from '../types/shop';
import { colors, shadow } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';
import { typography } from '../theme/typography';

interface ReviewsScreenProps {
  shop: Shop;
  role: ShopRole;
  onBack: () => void;
}

function sortReviews(reviews: ReviewListItem[], sort: ReviewSortOption): ReviewListItem[] {
  const copy = [...reviews];
  if (sort === 'lowest_rating') {
    copy.sort((a, b) => a.rating - b.rating || (a.submitted_at < b.submitted_at ? 1 : -1));
    return copy;
  }
  if (sort === 'no_reply') {
    return copy.filter((review) => !review.owner_reply);
  }
  return copy; // 이미 submitted_at 내림차순(최신순)으로 조회됨
}

export default function ReviewsScreen({ shop, role, onBack }: ReviewsScreenProps) {
  const {
    reviews,
    listStatus,
    listErrorMessage,
    sort,
    replyDraftId,
    replyDraftText,
    replyStatus,
    replyErrorMessage,
    fetchReviews,
    setSort,
    openReplyDraft,
    closeReplyDraft,
    setReplyDraftText,
    saveReply,
    deleteReply,
  } = useReviewsStore();

  useEffect(() => {
    fetchReviews(shop.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shop.id]);

  const visibleReviews = useMemo(() => sortReviews(reviews, sort), [reviews, sort]);

  const summary = useMemo(() => {
    if (reviews.length === 0) return null;
    const total = reviews.length;
    const sum = reviews.reduce((acc, review) => acc + review.rating, 0);
    const average = sum / total;
    const distribution = [5, 4, 3, 2, 1].map((star) => ({
      star,
      count: reviews.filter((review) => review.rating === star).length,
    }));
    return { total, average, distribution };
  }, [reviews]);

  return (
    <View style={styles.flex}>
      <View style={styles.header}>
        <Pressable onPress={onBack} testID="reviews-back" hitSlop={12}>
          <Text style={styles.backButtonText}>‹ 설정</Text>
        </Pressable>
        <Text style={styles.headerTitle}>리뷰 관리</Text>
        <Text style={styles.shopName}>{shop.name}</Text>
      </View>

      {listStatus === 'loading' ? (
        <ActivityIndicator style={styles.listLoading} />
      ) : listStatus === 'error' ? (
        <Text style={styles.errorText} testID="reviews-list-error">
          {listErrorMessage}
        </Text>
      ) : reviews.length === 0 ? (
        <View style={styles.emptyState} testID="reviews-empty">
          <View style={styles.emptyCircle}>
            <Text style={styles.emptyIcon}>★</Text>
          </View>
          <Text style={styles.emptyTitle}>아직 등록된 리뷰가 없어요</Text>
          <Text style={styles.emptySubtitle}>예약이 완료되면 고객에게 리뷰 요청이 자동으로 발송돼요</Text>
        </View>
      ) : (
        <>
          {summary ? (
            <View style={styles.summaryCard} testID="reviews-summary">
              <View style={styles.summaryTop}>
                <Text style={styles.summaryAverage}>{summary.average.toFixed(1)}</Text>
                <View style={styles.summaryTopRight}>
                  <StarRating rating={summary.average} size={20} testIDPrefix="reviews-summary" />
                  <Text style={styles.summaryCount}>리뷰 {summary.total}개</Text>
                </View>
              </View>
              {summary.distribution.map(({ star, count }) => (
                <View style={styles.distributionRow} key={star}>
                  <Text style={styles.distributionLabel}>{star}점</Text>
                  <View style={styles.distributionTrack}>
                    <View
                      style={[
                        styles.distributionFill,
                        { width: summary.total > 0 ? `${(count / summary.total) * 100}%` : '0%' },
                      ]}
                    />
                  </View>
                  <Text style={styles.distributionCount}>{count}</Text>
                </View>
              ))}
            </View>
          ) : null}

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterRow}>
            {REVIEW_SORT_OPTIONS.map((option) => {
              const selected = sort === option.value;
              return (
                <Pressable
                  key={option.value}
                  onPress={() => setSort(option.value)}
                  style={[styles.filterChip, selected && styles.filterChipSelected]}
                  testID={`reviews-sort-${option.value}`}
                >
                  <Text style={[styles.filterChipText, selected && styles.filterChipTextSelected]}>
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <FlatList
            testID="reviews-list"
            data={visibleReviews}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.listContent}
            ListEmptyComponent={
              <Text style={styles.emptyFilterText} testID="reviews-filter-empty">
                조건에 맞는 리뷰가 없어요.
              </Text>
            }
            renderItem={({ item }) => (
              <ReviewCard
                review={item}
                canReply={role === 'owner'}
                isDraftOpen={replyDraftId === item.id}
                draftText={replyDraftText}
                replyStatus={replyStatus}
                replyErrorMessage={replyErrorMessage}
                onOpenDraft={() => openReplyDraft(item.id, item.owner_reply)}
                onCloseDraft={closeReplyDraft}
                onChangeDraft={setReplyDraftText}
                onSaveDraft={() => saveReply(shop.id, item.id)}
                onDelete={() => deleteReply(shop.id, item.id)}
              />
            )}
          />
        </>
      )}
    </View>
  );
}

interface ReviewCardProps {
  review: ReviewListItem;
  canReply: boolean;
  isDraftOpen: boolean;
  draftText: string;
  replyStatus: 'idle' | 'submitting' | 'error';
  replyErrorMessage: string | null;
  onOpenDraft: () => void;
  onCloseDraft: () => void;
  onChangeDraft: (text: string) => void;
  onSaveDraft: () => void;
  onDelete: () => void;
}

function ReviewCard({
  review,
  canReply,
  isDraftOpen,
  draftText,
  replyStatus,
  replyErrorMessage,
  onOpenDraft,
  onCloseDraft,
  onChangeDraft,
  onSaveDraft,
  onDelete,
}: ReviewCardProps) {
  return (
    <View style={styles.card} testID={`review-card-${review.id}`}>
      <View style={styles.cardTopRow}>
        <StarRating rating={review.rating} size={16} testIDPrefix={`review-card-${review.id}`} />
        <Text style={styles.cardDate}>{formatMonthDayLabel(review.submitted_at)}</Text>
      </View>
      <Text style={styles.cardAuthor}>
        {maskCustomerName(review.customer_name)} · {review.service_name}
      </Text>
      {review.comment ? <Text style={styles.cardComment}>{review.comment}</Text> : null}

      {review.owner_reply ? (
        <View style={styles.replyBlock} testID={`review-reply-${review.id}`}>
          <Text style={styles.replyLabel}>사장님 답글</Text>
          <Text style={styles.replyText}>{review.owner_reply}</Text>
        </View>
      ) : null}

      {canReply ? (
        isDraftOpen ? (
          <View style={styles.replyDraft}>
            <TextInput
              style={styles.replyInput}
              placeholder="고객에게 남길 답글을 입력해주세요"
              value={draftText}
              onChangeText={onChangeDraft}
              multiline
              maxLength={300}
              testID={`review-reply-input-${review.id}`}
            />
            {replyStatus === 'error' && replyErrorMessage ? (
              <Text style={styles.errorText} testID={`review-reply-error-${review.id}`}>
                {replyErrorMessage}
              </Text>
            ) : null}
            <View style={styles.replyDraftActions}>
              <Pressable onPress={onCloseDraft} style={styles.replyCancelButton} testID={`review-reply-cancel-${review.id}`}>
                <Text style={styles.replyCancelText}>취소</Text>
              </Pressable>
              <Pressable
                onPress={onSaveDraft}
                style={styles.replySaveButton}
                disabled={replyStatus === 'submitting'}
                testID={`review-reply-save-${review.id}`}
              >
                {replyStatus === 'submitting' ? (
                  <ActivityIndicator size="small" color={colors.surface} />
                ) : (
                  <Text style={styles.replySaveText}>등록</Text>
                )}
              </Pressable>
            </View>
          </View>
        ) : (
          <View style={styles.rowActions}>
            <Pressable onPress={onOpenDraft} style={styles.ghostButton} testID={`review-reply-toggle-${review.id}`}>
              <Text style={styles.ghostButtonText}>{review.owner_reply ? '답글 수정' : '답글 남기기'}</Text>
            </Pressable>
            {review.owner_reply ? (
              <Pressable onPress={onDelete} style={styles.ghostButton} testID={`review-reply-delete-${review.id}`}>
                <Text style={styles.ghostButtonText}>삭제</Text>
              </Pressable>
            ) : null}
          </View>
        )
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
  errorText: {
    color: colors.danger,
    fontSize: typography.caption.fontSize + 1,
    marginTop: spacing.lg,
    marginHorizontal: spacing.xxl - 4,
  },
  emptyState: {
    alignItems: 'center',
    marginTop: spacing.xxl + 4,
    paddingHorizontal: spacing.xxl,
    gap: spacing.sm,
  },
  emptyCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.accentTint,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyIcon: {
    fontSize: 28,
    color: colors.accent,
  },
  emptyTitle: {
    fontSize: typography.title.fontSize - 1,
    fontWeight: typography.title.fontWeight,
    color: colors.ink900,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: typography.caption.fontSize + 1,
    color: colors.ink600,
    textAlign: 'center',
  },
  emptyFilterText: {
    textAlign: 'center',
    marginTop: spacing.xl,
    color: colors.ink600,
    fontSize: typography.body.fontSize,
  },
  summaryCard: {
    marginHorizontal: spacing.xxl - 4,
    marginBottom: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.sm,
    ...shadow.card,
  },
  summaryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.xs,
  },
  summaryAverage: {
    fontSize: typography.display.fontSize + 6,
    fontWeight: typography.display.fontWeight,
    color: colors.rating,
  },
  summaryTopRight: {
    gap: 2,
  },
  summaryCount: {
    fontSize: typography.caption.fontSize + 1,
    color: colors.ink600,
  },
  distributionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  distributionLabel: {
    width: 28,
    fontSize: typography.caption.fontSize,
    color: colors.ink600,
  },
  distributionTrack: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.neutralSurface,
    overflow: 'hidden',
  },
  distributionFill: {
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.rating,
  },
  distributionCount: {
    width: 24,
    textAlign: 'right',
    fontSize: typography.caption.fontSize,
    color: colors.ink600,
  },
  filterRow: {
    flexGrow: 0,
    paddingHorizontal: spacing.xxl - 4,
    marginBottom: spacing.md,
  },
  filterChip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.lg - 2,
    paddingVertical: spacing.sm,
    marginRight: spacing.sm,
    backgroundColor: colors.surface,
  },
  filterChipSelected: {
    backgroundColor: colors.ink900,
    borderColor: colors.ink900,
  },
  filterChipText: {
    fontSize: typography.caption.fontSize + 1,
    color: colors.ink600,
  },
  filterChipTextSelected: {
    color: colors.surface,
  },
  listContent: {
    paddingHorizontal: spacing.xxl - 4,
    paddingBottom: spacing.lg,
    gap: spacing.md,
  },
  card: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.lg - 2,
    marginBottom: spacing.md,
    gap: spacing.xs,
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardDate: {
    fontSize: typography.caption.fontSize,
    color: colors.ink400,
  },
  cardAuthor: {
    fontSize: typography.caption.fontSize + 1,
    color: colors.ink600,
  },
  cardComment: {
    fontSize: typography.body.fontSize,
    color: colors.ink900,
  },
  replyBlock: {
    marginTop: spacing.xs,
    backgroundColor: colors.bg,
    borderLeftWidth: 2,
    borderLeftColor: colors.ink900,
    borderRadius: radius.sm,
    padding: spacing.md,
    gap: 2,
  },
  replyLabel: {
    fontSize: typography.micro.fontSize,
    fontWeight: '600',
    color: colors.ink600,
  },
  replyText: {
    fontSize: typography.caption.fontSize + 1,
    color: colors.ink900,
  },
  rowActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm - 2,
  },
  ghostButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    minHeight: 44,
    justifyContent: 'center',
  },
  ghostButtonText: {
    fontSize: typography.caption.fontSize + 1,
    fontWeight: '600',
    color: colors.ink600,
  },
  replyDraft: {
    marginTop: spacing.sm,
    gap: spacing.sm,
  },
  replyInput: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    fontSize: typography.body.fontSize,
    color: colors.ink900,
    backgroundColor: colors.bg,
    minHeight: 72,
    textAlignVertical: 'top',
  },
  replyDraftActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing.sm,
  },
  replyCancelButton: {
    paddingHorizontal: spacing.lg - 2,
    paddingVertical: spacing.sm,
    minHeight: 44,
    justifyContent: 'center',
  },
  replyCancelText: {
    fontSize: typography.caption.fontSize + 1,
    fontWeight: '600',
    color: colors.ink600,
  },
  replySaveButton: {
    backgroundColor: colors.ink900,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  replySaveText: {
    fontSize: typography.caption.fontSize + 1,
    fontWeight: '600',
    color: colors.surface,
  },
});
