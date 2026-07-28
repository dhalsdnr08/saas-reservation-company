import { supabase, isSupabaseConfigured } from './supabase';
import { ensureShopOwnerSession } from './shopOwnerSession';

/**
 * 아직 "샵 선택" 화면이 없으므로, 현재 오너 세션이 가진 샵 중 가장 최근 등록한 샵을
 * "지금 관리 중인 샵"으로 취급한다. 오너가 샵을 여러 개 등록할 수 있게 되면
 * 별도의 샵 선택 화면이 필요하다.
 */
export async function fetchOwnerLatestShopId(): Promise<string | null> {
  if (!isSupabaseConfigured) return null;

  const session = await ensureShopOwnerSession();
  const ownerUserId = session?.user.id;
  if (!ownerUserId) return null;

  const { data, error } = await supabase
    .from('shops')
    .select('id')
    .eq('owner_user_id', ownerUserId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return data?.id ?? null;
}
