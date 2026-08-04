// 고객용 예약 신청 링크(app://reserve/{shop_id} 또는 웹 fallback ?shop_id=...)에서 shop_id를 추출한다.
export function extractShopIdFromUrl(url: string | null): string | null {
  if (!url) return null;

  try {
    const parsed = new URL(url);

    const queryShopId = parsed.searchParams.get('shop_id');
    if (queryShopId) return queryShopId;

    const match = parsed.pathname.match(/\/reserve\/([^/]+)/);
    if (match) return match[1];

    return null;
  } catch {
    return null;
  }
}

// 직원 초대 링크(app://staff-invite/{invite_code} 또는 웹 fallback ?staff_invite=...)에서 invite_code를 추출한다.
export function extractStaffInviteCodeFromUrl(url: string | null): string | null {
  if (!url) return null;

  try {
    const parsed = new URL(url);

    const queryInviteCode = parsed.searchParams.get('staff_invite');
    if (queryInviteCode) return queryInviteCode;

    const match = parsed.pathname.match(/\/staff-invite\/([^/]+)/);
    if (match) return match[1];

    return null;
  } catch {
    return null;
  }
}

// 리뷰 작성 링크(app://review/{review_token} 또는 웹 fallback ?review_token=...)에서 토큰을 추출한다.
export function extractReviewTokenFromUrl(url: string | null): string | null {
  if (!url) return null;

  try {
    const parsed = new URL(url);

    const queryReviewToken = parsed.searchParams.get('review_token');
    if (queryReviewToken) return queryReviewToken;

    const match = parsed.pathname.match(/\/review\/([^/]+)/);
    if (match) return match[1];

    return null;
  } catch {
    return null;
  }
}

// 웹에서 실행 중일 때만 현재 주소를 기준으로 공유 가능한 초대 링크를 만들 수 있다.
// 네이티브(iOS/Android)는 앱 전용 URL 스킴이 아직 없어 초대 코드만 안내하고 링크는 만들지 않는다.
export function buildStaffInviteLink(inviteCode: string): string | null {
  if (typeof window === 'undefined' || !window.location) return null;
  return `${window.location.origin}${window.location.pathname}?staff_invite=${inviteCode}`;
}
