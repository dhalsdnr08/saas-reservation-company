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
