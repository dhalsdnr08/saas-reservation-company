import { supabase } from './supabase';

/**
 * shops.owner_user_id / staff.user_id 기반 RLS 정책이 모두 auth.uid()를 기준으로 동작하므로,
 * 로그인 화면이 아직 없는 오너/직원 모두 익명 세션으로 실제 auth.uid()를 확보한다.
 * Supabase 프로젝트에서 Anonymous Sign-ins를 활성화해야 동작한다.
 */
export async function ensureAppSession() {
  const { data: existing } = await supabase.auth.getSession();
  if (existing.session) return existing.session;

  const { data, error } = await supabase.auth.signInAnonymously();
  if (error) throw error;
  return data.session;
}
