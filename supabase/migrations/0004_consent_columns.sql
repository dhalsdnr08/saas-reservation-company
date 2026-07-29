-- 개인정보 동의 컬럼 추가 (outbox/legal-note-2026-07-29.md 5번 공통 권고사항 반영)
-- product-spec.md 원칙 유지: 기존 shop_id 멀티테넌시/비동기 알림 큐 구조는 그대로 두고
-- 동의 여부/시각만 기록하는 컬럼을 추가한다.

alter table public.shops
  add column if not exists privacy_agreed_at timestamptz,
  add column if not exists terms_agreed_at timestamptz;

alter table public.reservations
  add column if not exists customer_consent_source text
    check (customer_consent_source in ('operator_entry', 'self_service')),
  add column if not exists customer_consented_at timestamptz;
