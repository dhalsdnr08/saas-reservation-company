import { supabase } from './supabase';

/**
 * shops.owner_user_id / RLS 정책이 auth.uid()를 기준으로 동작하므로,
 * 로그인 화면이 아직 없는 온보딩 단계에서도 익명 세션으로 실제 auth.uid()를 확보한다.
 * Supabase 프로젝트에서 Anonymous Sign-ins를 활성화해야 동작한다.
 */
export async function ensureShopOwnerSession() {
  const { data: existing } = await supabase.auth.getSession();
  if (existing.session) return existing.session;

  const { data, error } = await supabase.auth.signInAnonymously();
  if (error) throw error;
  return data.session;
}
