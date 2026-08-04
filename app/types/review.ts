// get_review_prompt RPC 응답 (고객용, 토큰으로 조회) — supabase/migrations/0010_reviews.sql
export interface ReviewPrompt {
  review_id: string;
  shop_name: string;
  service_name: string;
  start_at: string;
  rating: number | null;
  comment: string | null;
  submitted_at: string | null;
}

// submit_review RPC 응답
export interface ReviewSubmitResult {
  review_id: string;
  shop_name: string;
  rating: number;
  comment: string | null;
  submitted_at: string;
}

// 오너/직원용 리뷰 목록 조회 결과 (reviews + reservations 조인, 클라이언트에서 병합)
export interface ReviewListItem {
  id: string;
  rating: number;
  comment: string | null;
  submitted_at: string;
  owner_reply: string | null;
  owner_replied_at: string | null;
  customer_name: string;
  service_name: string;
  start_at: string;
}

export const REVIEW_RATING_LABELS: Record<number, string> = {
  1: '아쉬웠어요',
  2: '그저 그랬어요',
  3: '보통이었어요',
  4: '좋았어요',
  5: '최고였어요',
};

export type ReviewSortOption = 'recent' | 'lowest_rating' | 'no_reply';

export const REVIEW_SORT_OPTIONS: { value: ReviewSortOption; label: string }[] = [
  { value: 'recent', label: '최신순' },
  { value: 'lowest_rating', label: '평점 낮은순' },
  { value: 'no_reply', label: '답글 없음' },
];

// 오너/직원 목록에서 고객 실명 대신 노출하는 마스킹 이름 (예: "김민준" -> "김ㅇㅇ").
export function maskCustomerName(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return '고객';
  const first = trimmed[0];
  const maskLength = Math.max(trimmed.length - 1, 1);
  return first + 'ㅇ'.repeat(maskLength);
}
