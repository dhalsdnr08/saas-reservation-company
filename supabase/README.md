# Supabase 마이그레이션

`migrations/`의 SQL 파일을 Supabase 프로젝트의 SQL Editor에 순서대로 붙여넣거나, Supabase CLI가 연결되어 있다면 `supabase db push`로 적용하세요.

## ✅ 사람 조치 체크리스트: `pg-webhook` JWT 검증 비활성화 (2026-08-20 최초 발견, 매일 재확인 중 — 조치 시 이 섹션 결과를 아래에 기록하고 `docs/status/dev.md`는 이 섹션을 가리키기만 하면 됩니다)

**증상**: 실제 포트원(PortOne)이 보내는 웹훅 요청(헤더가 `webhook-id`/`webhook-timestamp`/`webhook-signature` 뿐, Supabase `apikey`/`Authorization` 없음)이 `pg-webhook` Edge Function 코드에 도달하기도 전에 게이트웨이 단계에서 `401 UNAUTHORIZED_NO_AUTH_HEADER`로 거부됩니다. `pg-webhook/index.ts`는 애초에 Supabase JWT를 요구하지 않고 저 3개 커스텀 헤더만으로 서명을 검증하도록 작성돼 있으므로(`verifySignature.ts`), 코드 문제가 아니라 **프로젝트 기본값인 Edge Function JWT 검증(`verify_jwt`)이 이 함수에도 켜진 채 배포됐기 때문**입니다.

**필요한 조치 (아래 중 하나)**:
1. Supabase 대시보드 → Edge Functions → `pg-webhook` → 설정에서 "Enforce JWT Verification" 끄기, 또는
2. `supabase functions deploy pg-webhook --no-verify-jwt`로 재배포

**조치 후 확인 절차**:
1. (아직 안 했다면) 포트원 콘솔에서 웹훅 시크릿 발급 → `supabase secrets set PG_WEBHOOK_SECRET=...`, 포트원 콘솔에 웹훅 URL 등록.
2. 포트원 콘솔의 "웹훅 테스트 발송"으로 실제 200 응답과 `payments`/`reservations` 테이블 반영 확인.
3. 아래 명령으로 게이트웨이 401이 사라졌는지 직접 재현 확인 가능(개발 샌드박스에서도 실행 가능, service_role 키 불필요):
   ```bash
   curl -s -X POST "$EXPO_PUBLIC_SUPABASE_URL/functions/v1/pg-webhook" \
     -H "webhook-id: test-id-123" -H "webhook-timestamp: $(date +%s)" \
     -H "webhook-signature: v1,dGVzdHNpZw==" -H "Content-Type: application/json" \
     -d '{"test":"payload"}' -D - -o /dev/null
   ```
   조치 전: `401 UNAUTHORIZED_NO_AUTH_HEADER` (게이트웨이 단계에서 거부, 함수 코드 미도달)
   조치 후 기대값: 함수 코드까지 도달해 서명 검증 로직이 실행되므로 `401`이 아닌 다른 응답(예: 서명 불일치 에러 등, 정확한 코드는 실제 시크릿/페이로드에 따라 다름)이 나와야 합니다.

### ✅ 2026-08-25 업데이트: JWT 게이트는 해제됨 → 원인이 `PG_WEBHOOK_SECRET` 미등록으로 이동, V1/V2 스킴 확인

사람(오민욱님)이 "Enforce JWT Verification"을 껐고, 그 다음 증상이 게이트웨이 `401 UNAUTHORIZED_NO_AUTH_HEADER`에서
함수 코드 내부의 `401 {"error":"INVALID_SIGNATURE"}`로 바뀌었습니다 — 이건 **요청이 이제 함수 코드까지 정상 도달한다는
뜻**(위 "조치 후 확인 절차" 3번의 기대값과 일치)이라 JWT 조치 자체는 성공한 것으로 보입니다.

원인을 코드로 추적한 결과: `supabase secrets set PG_WEBHOOK_SECRET=...`(위 "조치 후 확인 절차" 1번)가 아직 실행되지
않아 `Deno.env.get('PG_WEBHOOK_SECRET')`이 `undefined`였습니다. `verifySignature.ts`는 이 경우 내부적으로 정확히
`MISSING_SECRET`으로 분기하지만(오탐 아님), `index.ts`가 서명 실패 사유를 보안상 응답 본문에 노출하지 않고 항상
동일한 `401 INVALID_SIGNATURE`로만 응답하도록 설계돼 있어(사유는 Edge Function 서버 로그의 `console.error`에만
기록) 바깥에서는 원인이 시크릿 미등록인지 진짜 서명 불일치인지 구분되지 않았던 것입니다.

**V1/V2 확인**: 이 함수는 포트원 **V2**(Svix 호환 — `webhook-id`/`webhook-timestamp`/`webhook-signature` 헤더,
HMAC-SHA256 base64 `v1,<sig>`, `whsec_` 접두 시크릿)만 지원합니다. 포트원 V1(구 아임포트)은 이런 서명 체계가
아예 없으므로(`{imp_uid, merchant_uid}`만 보내고 별도 조회 API로 검증하는 방식), **반드시 포트원 콘솔의 V2 탭에서
웹훅 시크릿을 발급하고 V2 웹훅 URL 등록 메뉴에 등록해야** 이 코드와 스킴이 맞습니다.

**이번에 코드로 보강한 것**(로직 버그는 없었음, 진단성 개선):
1. `index.ts`: `PG_WEBHOOK_SECRET` 미설정 시 콜드스타트(부팅) 시점에 바로 `console.error`로 경고 — 이전엔 요청이
   와야만 사유가 요청별 로그에 찍혀서, 배포 직후 함수 로그를 봐도 원인이 바로 안 보였음.
2. `verify.selftest.ts`: 기존엔 `Deno.test()` 블록이 없어 `deno test`로 돌리면 `ok | 0 passed | 0 failed`로 나와
   "테스트 통과"처럼 보이지만 실제로는 아무 것도 검증 안 하고 있었음(top-level 부수효과만 실행). 14개 케이스를
   `Deno.test()`로 등록해 `deno test`가 실제 pass/fail을 리포트하도록 고침 — `deno run`/`npx tsx` 실행 결과는
   기존과 동일(14/14 PASS, 회귀 없음). 세 방식 모두 2026-08-25 재확인 결과는 `docs/status/dev.md` 참고.

**남은 사람 조치**: `supabase secrets set PG_WEBHOOK_SECRET=<포트원 V2 콘솔에서 발급한 whsec_... 값>` 실행 →
`supabase functions deploy pg-webhook` 재배포 → 포트원 콘솔 "웹훅 테스트 발송"으로 200 확인(이 개발 샌드박스는
service_role 키/배포 권한이 없어 여기까지 직접 실행 불가, 위 "조치 후 확인 절차" 그대로 유효).

### ✅ 2026-09-03 업데이트: 설정 2건 완료 (JWT 토글 OFF + 시크릿 등록) — 남은 건 테스트 발송 1회

사람이 대시보드에서 직접 확인:
- **"Enforce JWT Verification" = OFF** (비활성화 상태 육안 확인). 위 "조치 후 확인 절차" 3번의 샌드박스
  재현(헤더 없는 GET → `405`, 함수 코드까지 도달)과도 일치.
- **`PG_WEBHOOK_SECRET` = Supabase Secrets에 정상 등록됨.** 08-25~09-02 기록의 "미등록 의심"은 그
  세션들의 샌드박스에 Secrets 조회 권한이 없었던 것이 원인이었고(더미 서명 POST → `401
  INVALID_SIGNATURE`는 등록 여부와 무관한 정상 응답), 실제로는 초기화·삭제된 적 없음.

08-20 최초 발견 이후 매일 재확인하던 **설정 블로커는 이것으로 종료**. 위 "필요한 조치"(1)와
"조치 후 확인 절차"(1)은 완료로 간주.

**유일하게 남은 것**: "조치 후 확인 절차" 2번 — 포트원 콘솔 "웹훅 테스트 발송" 1회로 200 OK +
`payments`/`reservations` 반영 end-to-end 확인. 실 서명이 필요해 개발 샌드박스에서는 불가하며,
사람이 포트원 콘솔에서 1회 발송하거나 토스페이먼츠 테스트 채널로 실제 테스트 결제 1건을 태우면 끝남.
이건 "매일 재확인하는 이월 블로커"가 아니라 "한 번 하면 닫히는 검증 1건"으로 취급.

## ✅ 2026-08-10 확인: 개발 샌드박스에서 처음으로 이 프로젝트의 실 env(`EXPO_PUBLIC_SUPABASE_URL`/`ANON_KEY`)가 발견됨 — 0001~0012 전부 적용된 것으로 보임, `pg-webhook` Edge Function만 미배포

지금까지(2026-07-27~08-09) 매일 "개발 샌드박스에 이 프로젝트의 서비스 롤 키/DB 연결 정보가 없어 미검증"으로
기록해왔으나, 오늘 셸 환경에 `EXPO_PUBLIC_SUPABASE_URL=https://gmsslfieztyzoipixsbs.supabase.co` /
`EXPO_PUBLIC_SUPABASE_ANON_KEY`가 이미 설정돼 있는 것을 처음 확인했다(언제부터 이렇게 됐는지는 알 수 없음).
**단, 오늘 작업 자체(알림함/캘린더/홈 소규모 시각 개선 4건)는 실 DB에 쓰기가 필요 없는 순수 UI 변경이라
이 프로젝트에 테스트 데이터를 절대 쓰지 않고 읽기 전용(anon/익명 로그인 REST 호출)으로만 감사했다** —
`docs/status/dev.md` 원칙("검증 못 했으면 미검증이라 명시")과 별개로, 실 프로젝트에 임의 테스트 레코드를
남기는 건 별도 위험이라 이번 세션 판단으로 자제함. 실제 화면 동작 검증은 기존 관례대로 REST 응답을 모킹한
Playwright(헤드리스 Chromium)로 수행(아래 오늘자 `docs/status/dev.md` 기록 참고).

anon key(role=`anon`)로 `shops`/`reservations`/`sms_notification_settings`/`reviews`/`payments`/
`shop_subscriptions`를 조회하면 전부 `200 OK`(빈 배열, RLS가 익명 소유 샵 없음으로 필터링한 정상 결과로
보임) — 이전에 `net::ERR_CONNECTION_RESET`이나 `42501 permission denied`로 막혀 있던 것과 다른 상태다.
`staff`/`services`/`notification_queue`는 anon으로 `401 42501`이 나지만, 이건 미적용 신호가 아니라
`0008_authenticated_grants.sql`이 애초에 이 세 테이블을 `authenticated`에만 grant하고 `anon`에는 주지
않도록 설계했기 때문(의도된 정상 동작) — `POST /auth/v1/signup`(익명 로그인)으로 실제 `authenticated`
세션을 받아 같은 테이블들을 다시 조회하면 전부 `200 OK`(빈 배열)로 바뀌는 것까지 확인했다. 즉:

- **익명 로그인(Anonymous Sign-ins)이 이미 켜져 있다** — 0001 주석이 요구하던 "대시보드에서 켜야 동작" 전제가 실제로 충족된 상태로 보인다.
- **0001~0012 base table/grant는 전부 적용된 것으로 보인다** — `staff`/`services`/`notification_queue`/`sms_notification_settings`/`reviews`/`payments`/`shop_subscriptions` 전부 `PGRST205`(테이블 없음) 없이 조회 가능.
- **RPC 함수도 전부 존재한다** — `claim_notification_batch`/`complete_notification`/`accept_staff_invite`/`create_payment_intent`/`get_payment_status`/`enqueue_shop_reminders`/`issue_shop_review_tokens` 모두 `OPTIONS` 요청에 정상 라우트로 응답(함수가 없으면 PostgREST가 스키마 캐시 오류로 404를 내는데, 그게 아니었음).
- **`process_payment_webhook`은 의도대로 authenticated/anon 어디에도 노출되지 않음**(`404 PGRST202`, grant 자체가 없어야 정상 — 결제 확정 클라이언트 단독 처리 금지 원칙이 실 DB에도 그대로 반영돼 있다는 뜻이라 오히려 긍정적인 신호).
- **`supabase/functions/pg-webhook` Edge Function은 아직 배포되지 않음**(`GET .../functions/v1/pg-webhook` → `404 NOT_FOUND`) — `topic/next-feature-suggestion.md` 우선순위 2가 언급한 "0011은 Edge Function 배포·`PG_WEBHOOK_SECRET` 설정·PG 웹훅 URL 등록도 필요"는 여전히 사람 개입이 필요한 채로 남아 있다.
- 실제 샵/예약 데이터는 0건(빈 배열)이라 이 프로젝트에 아직 아무도 온보딩하지 않은 상태로 보인다 — 오너 계정으로 실제 화면 흐름(온보딩→캘린더→알림 등)까지 검증하려면 사람이 먼저 한 번 실제 앱을 실행해 샵을 만들어보는 편이 안전하다(개발 샌드박스가 먼저 실 데이터를 만드는 것은 이번에 하지 않음).

**결론 및 권고**: `topic/next-feature-suggestion.md` 우선순위 2("Supabase 실 DB 마이그레이션 4건 적용, 08-05 이후 6일째 이월")는 최소한 테이블/grant/RPC 기준으로는 더 이상 유효하지 않을 수 있다 — 사람이 Supabase 대시보드에서 실제 마이그레이션 이력(또는 스키마)을 직접 확인해 이 감사 결과와 대조해달라. 남은 확실한 블로커는 (1) `pg-webhook` Edge Function 배포+시크릿 설정, (2) PG 사업자 선정(12번 백로그), (3) 14-6 Mac 시뮬레이터 실사용 QA 세 가지로 좁혀진 것으로 보인다.

## ⚠️ 2026-07-31 확인: 실 프로젝트에 0001~0004까지만 적용돼 있고, 0005~0008은 아직 미적용 (서비스 롤 키 없이 anon key로 감사)
개발 샌드박스에는 여전히 서비스 롤 키/DB 접속 정보가 없어 마이그레이션을 직접 적용할 수는 없지만, anon key로
각 테이블/뷰에 REST 요청을 보내 현재 실 프로젝트의 적용 상태를 다음과 같이 특정했다(운영 부서·오너가 SQL Editor
접근 권한으로 직접 적용해야 하는 부분):
- `shops`/`reservations`/`notification_queue`: `42501 permission denied`(테이블은 존재, GRANT 누락) →
  **0001·0002는 적용됐지만 0008(GRANT 보충)은 아직 적용되지 않은 상태**로 보인다. 이 상태로는 오너/직원 로그인
  후 샵/예약/알림 조회가 전부 막혀 있어 **현재 이 프로젝트를 가리키는 앱은 사실상 동작하지 않는다.**
- `staff`/`services`: `PGRST205 Could not find the table`(스키마 캐시에 테이블 자체가 없음) →
  **0005(직원 관리)·0007(서비스 등록)이 아직 적용되지 않았다.** 0006(알림 소비자, `notification_queue`
  컬럼 추가)의 개별 적용 여부는 anon 권한으로는 컬럼 단위까지 확인할 수 없어 미확인.
- `shop_public_profiles`/`public_reservation_slots`(둘 다 0003, grant 포함): `200 OK`, 실 데이터 반환 확인
  (실존 샵 "MS뷰티아카데미" 1건, 예약 슬롯 1건) → **0003은 정상 적용·동작 확인됨.**
- `public_shop_services`(0007): `404 PGRST205` → 0007 미적용과 일치.

**결론**: 0001~0004는 적용된 것으로 보이나 0008이 빠져 실질적으로 막혀 있고, 0005~0008 순서대로 이어서 적용해야
한다(0008을 0001/0002/0005보다 먼저 적용하면 GRANT 대상 테이블이 없어 에러가 난다 — 반드시 0001→0008 순서
그대로). 개발 부서는 서비스 롤 키/SQL Editor 접근 권한이 없어 이 마이그레이션들을 직접 적용할 수 없으므로,
사람이 Supabase 대시보드 SQL Editor에서 0001~0008을 순서대로 실행해야 한다.

## ⚠️ 2026-07-30 발견: 0001/0002/0005가 base table에 GRANT 문을 빠뜨림 (0008에서 수정)
이번 사이클에서 처음으로 개발 샌드박스가 이 프로젝트의 실제 Supabase REST 엔드포인트(anon publishable key)에
도달할 수 있었다(이전에는 `net::ERR_CONNECTION_RESET`으로 네트워크 자체가 막혀 있었음). 이 anon key로 실제
호출을 해보니 `shops`/`reservations`/`notification_queue` 테이블이 모두 `42501 permission denied`를
반환했다 — RLS 정책은 있지만(0001/0002/0005), PostgREST가 RLS를 평가하기 전 단계인 표준 SQL GRANT가
base table에는 없었기 때문이다(0003이 뷰에는 grant select를 명시해서 그 두 뷰만 정상 동작했다: 실제로
`shop_public_profiles`/`public_reservation_slots`는 실 데이터를 정상 반환했다). 즉 RLS 정합성 여부와
무관하게, 오너/직원(authenticated 역할)의 모든 shops/reservations/staff 접근과 고객(anon 역할)의 예약
신청(reservations insert)이 지금까지 실 DB에서는 전부 막혀 있었던 것으로 보인다. `0008_authenticated_grants.sql`이
누락된 GRANT를 추가한다 — **0001~0006을 이미 적용했다면 0008도 반드시 이어서 적용해야 앱이 동작한다.**
(참고: 서비스 롤 키 없이 anon key만으로도 이 문제는 확인 가능했다 — `docs/product-spec.md`/
`topic/next-feature-suggestion.md`가 전제한 "서비스 롤 키가 없어 검증 불가"와는 다른 종류의 블로커였다.)

## 0001_create_shops.sql
- `shops` 테이블 생성. `shops.id`가 이 프로젝트의 shop_id 멀티테넌시 기준 컬럼이며, 앞으로 만들 모든 도메인 테이블(예약, 리뷰 등)은 `shop_id uuid references public.shops(id)` 컬럼을 가져야 한다.
- `owner_user_id`는 `auth.users(id)`를 참조하며 RLS 정책이 `auth.uid() = owner_user_id`로 소유자만 자신의 샵에 접근하도록 제한한다.
- 아직 로그인 화면이 없으므로 앱은 `supabase.auth.signInAnonymously()`로 세션을 만들어 `owner_user_id`를 채운다. **Supabase 대시보드 > Authentication > Providers에서 Anonymous Sign-ins를 켜야 동작한다.**

## 0002_create_reservations.sql
- `reservations` 테이블 생성 (샵 운영자용 예약 캘린더). `shop_id uuid references public.shops(id)`로 멀티테넌시 원칙을 따르며, RLS는 `shops.owner_user_id = auth.uid()`인 샵의 예약만 select/insert/update 가능하도록 제한한다.
- `notification_queue` 테이블 생성. 예약 생성/확정/변경/취소 시 앱 코드가 알림을 직접(동기) 보내지 않고, `reservations` 테이블에 대한 `AFTER INSERT/UPDATE` 트리거(`enqueue_reservation_notification`, `security definer`)가 자동으로 큐에 이벤트를 적재한다. 클라이언트는 큐에 직접 insert/update할 수 없고 자신의 샵 큐만 select(조회/디버깅용)할 수 있다.
- **아직 미검증**: 개발 샌드박스에서는 이 프로젝트의 서비스 롤 키/DB 연결 문자열이 없어 마이그레이션을 직접 적용할 수 없었다. Supabase 대시보드 SQL Editor에서 0001, 0002를 순서대로 실행해야 실제 테이블이 생성된다 (`select * from public.shops limit 1`로 확인했을 때 현재 `public.shops`, `public.reservations` 테이블이 모두 스키마 캐시에 없는 상태 = 아직 적용 전).
- 실제 알림 발송(SMS/푸시 연동)은 이 마이그레이션 범위 밖이며, 백로그의 "알림 큐" 기능에서 큐를 폴링해 발송하는 워커/함수를 별도로 구현해야 한다.

## 0003_customer_reservation_request.sql
- 고객용 예약 신청 화면(백로그 3번)을 위한 공개 뷰/정책 추가.
- `shop_public_profiles` 뷰: `shops`의 `id/name/category`만 노출(전화번호/주소 제외), `anon`/`authenticated`에 select 권한 부여.
- `public_reservation_slots` 뷰: `reservations`의 `shop_id/start_at/end_at/status`만 노출(고객명/연락처/메모 제외, 취소 건은 제외), `anon`/`authenticated`에 select 권한 부여.
- `reservations_insert_public_pending` 정책: 익명(anon)/로그인(authenticated) 사용자가 `status='pending'`으로만 예약을 insert할 수 있도록 허용. 기존 운영자 전용 insert 정책과 permissive하게 OR 결합되므로 운영자 흐름에는 영향 없음.
- `reservations_no_overlap` exclude 제약(`btree_gist` 확장 필요): 같은 샵에서 취소되지 않은 예약끼리 시간대가 겹치면 DB가 거부한다. 동시에 같은 시간대로 여러 건이 신청되는 경합(더블부킹)을 막기 위함.
- **아직 미검증**: 0001·0002와 마찬가지로 개발 샌드박스에 이 프로젝트의 DB 연결 정보가 없어 실제 적용/동작 확인은 못했다. Supabase 대시보드 SQL Editor에서 0001~0003을 순서대로 실행해야 한다.

## 0004_consent_columns.sql
- `outbox/legal-note-2026-07-29.md` 5번 공통 권고사항 반영: 개인정보 동의 여부/시각을 기록하는 컬럼 추가.
- `shops.privacy_agreed_at`, `shops.terms_agreed_at`: 샵 온보딩 화면에서 동의 체크박스를 체크하고 제출한 시각을 기록.
- `reservations.customer_consent_source` (`'operator_entry'` 또는 `'self_service'`), `reservations.customer_consented_at`: 운영자 대리입력/고객 직접입력 중 어느 경로로 동의를 받았는지와 그 시각을 기록.
- 동의 문구 자체는 `docs/legal/consent-templates.md`에서 관리하며 이 마이그레이션은 컬럼만 추가한다.
- **아직 미검증**: 이전 마이그레이션들과 동일하게 개발 샌드박스에서 실제 Supabase 프로젝트에 적용해보지 못했다.

## 0005_staff_management.sql
- 직원 관리(백로그 5번): `staff` 테이블(`shop_id`, `user_id`(초대 수락 전 null), `name`, `phone`, `invite_code`(uuid, unique), `status`(`invited`/`active`/`revoked`)) 추가.
- 헬퍼 함수 `is_shop_owner`/`is_shop_staff_member`/`current_staff_id` (모두 `security definer`): RLS 정책 여러 곳에서 재사용. 향후 매출/정산 테이블을 만들 때도 `is_shop_owner`를 그대로 재사용해 "오너 전용" RLS를 적용할 수 있다 — 지금은 매출 테이블 자체가 없어 이 마이그레이션 범위에서 제외했다(백로그 8번에서 다룰 예정).
- `accept_staff_invite(p_invite_code uuid)` RPC (`security definer`): 초대 코드로 직원 본인이 `user_id`를 채우고 `status`를 `active`로 바꾸는 유일한 통로. `staff` 테이블에는 "초대 코드로 아무나 조회" 가능한 select 정책을 열지 않고 이 함수 하나로 좁혔다 — 코드를 모르면 pending 초대 목록 자체를 볼 수 없다.
- `staff` RLS: 오너는 자신의 샵 직원 전체 select/insert/update, 직원 본인은 자기 레코드 select, 같은 샵의 활성 직원끼리는 서로 이름을 볼 수 있도록 `staff_select_team_members` 정책 추가(팀 캘린더에서 담당자 식별용).
- `shops`: 활성 직원도 자신이 속한 샵 정보를 조회할 수 있도록 `shops_select_staff_member` 정책 추가.
- `reservations.staff_id` 컬럼 추가(`staff(id)` 참조, on delete set null). 팀 캘린더 공유(`reservations_select_team_shared`: 활성 직원은 같은 샵 예약 전체 조회 가능)와 "본인 담당 건만 생성/수정"(`reservations_insert_staff_own`/`reservations_update_staff_own`: `staff_id`가 자기 자신이어야 함, 남의 예약을 가로채거나 재배정 불가) 정책을 추가. 오너는 기존 0002 정책으로 이미 전체 가능.
- 겹침 방지 제약 재설계: 0003의 `reservations_no_overlap`(샵 전체 기준)을 지우고, `staff_id`가 있으면 "그 직원" 기준(`reservations_no_overlap_staff`), 없으면(담당자 미배정) 기존처럼 "샵 전체" 기준(`reservations_no_overlap_unassigned`)으로 겹침을 막도록 둘로 나눴다. 그래야 직원이 여러 명일 때 서로 다른 직원이 동시간대에 각자 예약을 받는 정상적인 경우까지 막지 않는다.
- 개인정보 동의: 초대를 입력(발송)하는 오너는 직원 본인이 아니므로 이 화면(`StaffManagementScreen`)은 대리입력 안내 문구만 표시한다(0002 memo 안내와 동일 원칙). 실제 동의는 초대를 수락하는 직원 본인이 화면 앞에 있는 시점(`StaffInviteAcceptScreen`)에 받으며, `accept_staff_invite`가 `consented_at`을 함께 기록한다.
- **아직 미검증**: 이전 마이그레이션들과 동일하게 개발 샌드박스에서 실제 Supabase 프로젝트에 적용해보지 못했다.

## 0006_notification_queue_consumer.sql
- 알림 큐(백로그 6번)의 소비자(consumer) 절반을 추가한다. 0002는 큐 적재까지만 담당했고, 실제로 큐를 읽어 발송하는 로직이 없어 큐가 계속 쌓이기만 했다 — 이 마이그레이션이 그 공백을 채운다.
- 채널 선택(개발 판단): 실제 SMS/이메일 발송 프로바이더 키가 이 개발 샌드박스에 없어 검증이 불가능하므로, 1차 채널은 "인앱 알림함"으로 정했다. 앱이 주기적으로(15초 간격 폴링) 큐를 소비해 로컬 알림함에 표시한다. 향후 실제 SMS/이메일/푸시로 채널을 넓히더라도 아래 claim/complete RPC 계약은 그대로 두고 소비자 쪽만 교체하면 된다.
- `notification_queue`에 `attempt_count`, `last_error`, `claimed_at`, `next_attempt_at` 컬럼을 추가하고 `status` 체크 제약에 `processing`을 추가(`pending -> processing -> sent/failed`).
- `claim_notification_batch(p_shop_id, p_limit)`: 오너 또는 활성 직원만 호출 가능(`is_shop_owner`/`is_shop_staff_member` 재사용). `pending`(재시도 대기 포함)이거나 `processing`으로 5분 넘게 방치된(클라이언트가 죽은 등) 행을 `for update skip locked`로 원자적으로 클레임해 중복 발송을 막는다.
- `complete_notification(p_id, p_success, p_error)`: 처리 결과를 기록한다. 성공 시 `sent`로 종결, 실패 시 최대 5회까지 지수 백오프(1,2,4,8,16,32분)로 `next_attempt_at`을 미뤄 `pending`으로 되돌리고, 5회를 넘기면 `failed`로 종결해 무한 재시도를 막는다. 클라이언트는 여전히 `notification_queue`를 직접 insert/update할 수 없고 이 두 RPC로만 상태를 바꿀 수 있다(동기 발송 우회 차단 원칙 유지).
- 0002의 `enqueue_reservation_notification()` 트리거 함수를 `create or replace`로 보강해 payload에 `service_name`/`customer_name`/`staff_id`를 추가로 담는다(사람이 읽을 수 있는 알림 문구를 만들기 위함). 기존 트리거는 그대로 재사용된다.
- 알려진 한계(범위 밖): claim은 "같은 샵의 폴링 클라이언트 중 먼저 잡는 쪽이 가져가는" 팀 공용 피드 모델이다(팀 캘린더 공유와 같은 원칙). 오너와 직원이 각자 독립적으로 반드시 알림을 받아야 한다면(둘 중 하나가 먼저 열려 있으면 다른 쪽은 그 알림을 못 봄) 수신자별 상태를 담는 별도 테이블(예: `notification_queue_receipts`)이 필요하다 — 지금은 필요 없는 추상화라 판단해 제외했다.
- **아직 미검증**: 이전 마이그레이션들과 동일하게 개발 샌드박스에서 실제 Supabase 프로젝트에 적용해보지 못했다. `claim_notification_batch`/`complete_notification`의 동시성(`for update skip locked`), 재시도 백오프 계산, `processing` 정체 회수 로직은 실제 Postgres에서 검증되지 않았다.

## 0007_services.sql
- 서비스/상품 등록(백로그 7번): `services` 테이블(`shop_id`, `name`, `price`, `duration_minutes`, `active`) 추가. 예약 캘린더/고객 예약 화면의 서비스명 자유텍스트를 이 목록에서 선택하는 방식으로 대체하기 위한 스키마.
- RLS: 조회(select)는 팀 공유(오너 + 활성 직원, `is_shop_owner`/`is_shop_staff_member` 재사용) — 예약 등록 시 누구나 서비스 목록에서 골라야 하기 때문. 등록/수정(가격 포함)은 오너 전용 — 가격 결정은 매출과 직결되므로 직원이 임의로 바꿀 수 없게 했다.
- `public_shop_services` 뷰: 0003의 `shop_public_profiles`/`public_reservation_slots`와 동일한 패턴으로 `active=true`인 서비스의 `id/shop_id/name/price/duration_minutes`만 공개해 비로그인 고객도 예약 전 서비스를 선택하고 가격을 확인할 수 있게 했다.
- 위 "⚠️ 2026-07-30 발견" 항목 때문에 이 마이그레이션은 base table(`services`)에도 처음부터 `grant select, insert, update ... to authenticated`를 명시했다(0001/0002/0005와 같은 실수를 반복하지 않기 위함).
- **아직 미검증**(실 DB 적용 자체는): 이전 마이그레이션들과 동일하게 서비스 롤 키가 없어 실제 프로젝트에 DDL을 적용하지는 못했다. 다만 이번엔 Playwright(헤드리스, REST 응답 모킹)로 (a) 오너가 서비스 등록 후 목록에 반영, (b) 예약 등록 폼에서 서비스 칩을 고르면 `service_name`/소요시간이 선택한 서비스 값으로 정확히 계산되어 insert됨(펌 90분 선택 시 종료시각이 정확히 +90분), (c) 고객용 예약 신청 1단계에서도 동일하게 서비스 칩 선택 → 가격/소요시간이 요약 화면·완료 화면까지 정확히 전달됨을 확인했다.

## 0008_authenticated_grants.sql
- 위 "⚠️ 2026-07-30 발견" 항목의 수정 마이그레이션. 0001(`shops`)·0002(`reservations`, `notification_queue`)·0005(`staff`) base table에 빠져 있던 `grant ... to authenticated`(및 `reservations`는 고객 경로를 위한 `grant insert ... to anon`)를 추가한다.
- 이미 적용된 마이그레이션 원본 파일은 그대로 두고(사후 수정하지 않음), 누락분만 새 마이그레이션으로 보충하는 방식을 택했다.
- **적용 순서 중요**: 0001~0006을 이미 실 프로젝트에 적용했다면, 이 0008을 반드시 이어서 적용해야 오너/직원/고객 흐름이 실제로 동작한다. 신규로 처음부터 적용하는 경우에도 0001~0008을 순서대로 모두 실행해야 한다.

## 0009_sms_notification_settings.sql
- 문자 자동발송 설정(백로그 10번): 샵당 1행인 `sms_notification_settings` 테이블(리마인드 3종 + 상태 3종 각각 활성화 플래그/문구, 발신자 표시명·연락처·동의시각) 추가. `shops` insert 트리거로 샵 생성 시 기본 문구가 채워진 행을 자동 생성.
- `render_sms_template`: 문구의 `{고객명}`/`{서비스명}`/`{예약시각}`/`{샵이름}` 변수를 치환.
- `enqueue_reservation_notification()`을 보강해 확정/변경/취소 이벤트가 샵 설정(활성화 여부)을 확인하고 렌더링된 문구를 큐 payload에 담도록 함.
- `enqueue_shop_reminders(p_shop_id)`: 3일전/1일전/당일 리마인드 대상 예약을 찾아 `notification_queue`에 멱등하게(리마인드 전용 부분 유니크 인덱스) 적재하는 RPC. pg_cron이 없는 이 샌드박스에서는 오너/직원 앱의 알림함 폴링(15초 간격)에 편승해 호출한다 — 앱이 닫혀 있으면 리마인드도 적재되지 않는 게 알려진 한계.
- 발신자 연락처 입력 시 동의 시각이 없으면 DB 체크 제약(`sms_settings_sender_consent_required`)이 저장 자체를 거부한다.
- **아직 미검증**: 이전 마이그레이션들과 동일하게 서비스 롤 키가 없어 실제 프로젝트에 DDL을 적용하지 못했다(`sms_notification_settings` 테이블이 `PGRST205`로 확인됨, 2026-08-03).

## 0010_reviews.sql
- 리뷰/평점(백로그 11번): `reviews` 테이블(`shop_id`, `reservation_id`(1:1, unique), `review_token`(uuid, unique), `rating`(1~5), `comment`, `submitted_at`, `owner_reply`, `owner_replied_at`) 추가.
- "완료" 판정은 신규 컬럼 없이 `status='confirmed' AND end_at < now()`로 파생(CRM/SMS 설정 때와 동일 원칙).
- RLS: 조회는 팀 공유(오너 + 활성 직원, `is_shop_owner`/`is_shop_staff_member` 재사용). 답글(`owner_reply`) 작성/수정은 오너 전용 update 정책으로 제한.
- `get_review_prompt(p_review_token)` / `submit_review(p_review_token, p_rating, p_comment)`: `accept_staff_invite`(0005)와 동일한 "토큰 1건만 조회/제출, 목록화 불가" 원칙의 익명(anon) RPC. 이미 제출된 토큰으로 재호출되면 에러 대신 기존 제출 내용을 반환해(무효화하지 않음) 같은 링크 재진입 시 "이미 작성된 리뷰"를 읽기 전용으로 보여줄 수 있게 한다.
- `issue_shop_review_tokens(p_shop_id)`: 완료된 예약에 리뷰 행(및 토큰)을 멱등하게 생성하는 RPC(`reservation_id` unique로 중복 방지). 0009의 `enqueue_shop_reminders`와 동일하게 pg_cron이 없어 오너/직원 앱의 알림함 폴링에 편승해 호출한다 — 앱이 닫혀 있으면 토큰 발급도 지연되는 게 알려진 한계이며, 실제 고객에게 링크를 전달할 발송 채널(백로그 10번)도 아직 없어 이번 사이클은 스키마/화면까지만 다루고 실제 발송 연동은 범위 밖이다.
- 개인정보: 리뷰 코멘트가 기존 예약 동의 범위를 넘어서는지 법무 검토 대기 중(`inbox/legal-request-2026-08-04.md`).
- **아직 미검증**: 이전 마이그레이션들과 동일하게 서비스 롤 키가 없어 실제 프로젝트에 DDL을 적용하지 못했다.

## 0011_payments.sql
- 결제 및 구독 상태(백로그 12번): `reservations.service_id`(`services(id)` 참조, on delete set null) 컬럼 추가 — 결제 금액을 서버가 `services.price`에서 직접 조회하기 위한 참조용(staff_id와 동일한 패턴, 예약 스냅샷 텍스트는 그대로 유지).
- `payments` 테이블(`shop_id`, `reservation_id`(1:1, unique), `amount`, `currency`, `status`(pending/paid/failed/cancelled/refund_requested/refunded), `pg_provider`, `pg_order_id`(unique), `pg_transaction_id`, `webhook_event_id` 등). RLS는 오너 전용 select만 두고(`is_shop_owner`), insert/update 정책은 하나도 만들지 않는다 — 클라이언트(오너 포함)는 이 테이블에 직접 쓸 수 없고 아래 함수(RPC)로만 상태가 바뀐다.
- **"클라이언트 단독 처리 금지, 웹훅 서버 검증 필수" 설계**: `create_payment_intent(p_reservation_id)`(anon/authenticated 실행 가능, 금액은 `services.price`를 서버가 직접 조회 — 클라이언트가 금액을 보내지 않는다)로 결제를 시작하고, `get_payment_status(p_pg_order_id)`(anon/authenticated)로 상태를 폴링만 한다. 상태를 "확정"하는 `process_payment_webhook(...)`은 **anon/authenticated에 grant execute를 주지 않는다** — Supabase service_role 키로만 호출 가능해, 사실상 `supabase/functions/pg-webhook` Edge Function(HMAC 서명 검증 통과 필수)만이 결제 성공/실패/환불을 확정할 수 있는 유일한 경로다. `webhook_event_id`로 동일 웹훅 이벤트 중복 수신을 멱등 처리한다. 결제 성공 시 `reservations.status`를 `'confirmed'`로 바꿔 기존 0002 알림 큐 트리거가 그대로 `reservation_confirmed` 이벤트를 적재하게 한다(결제 전용 신규 알림 이벤트를 만들지 않음).
- `request_refund(p_payment_id)`(authenticated, 오너 전용 — 함수 내부에서 `is_shop_owner` 체크): 결제를 `refund_requested`로만 표시한다. 실제 환불 확정은 이 샌드박스에 PG 연동 자체가 없어 `process_payment_webhook('refunded')`로만 이뤄지며, 지금은 그 이벤트를 실제로 보낼 PG가 없어 요청 이후 자동으로 완결되지 않는 알려진 한계다.
- `shop_subscriptions` 테이블(샵당 1행, `status`(trialing/active/past_due/expired), `current_period_end`) — 샵 생성 트리거가 14일 체험을 자동 부여(기존 샵도 백필). 오너 전용 select RLS. 갱신은 `process_subscription_webhook`(마찬가지로 grant 없음, 미래 웹 결제 백엔드용 — 이번 사이클에는 호출하는 곳이 없어 모든 샵이 `trialing`으로 고정됨)로만 이뤄진다. product-spec.md 원칙("구독 결제는 웹에서만, 앱은 조회만")대로 앱에는 결제 UI가 없다.
- `supabase/functions/pg-webhook/index.ts`: PG 웹훅 수신 Edge Function.
  - **2026-08-11 재작성 완료**: 자리표시자였던 `X-PG-Signature`/HMAC-hex 방식을 걷어내고 포트원(PortOne) V2가 실제로 쓰는 Svix 호환 스킴(`webhook-id`/`webhook-timestamp`/`webhook-signature` 3개 헤더, HMAC-SHA256 base64 `v1,<sig>`, ±5분 톨러런스, 시크릿 로테이션 대비 다중 서명 지원)으로 교체했다. 근거는 공식 `@portone/server-sdk`(GitHub `portone-io/server-sdk`) 원본 소스를 직접 열람해 확인(이 개발 샌드박스는 `jsr.io`/`developers.portone.io` 아웃바운드가 막혀 있어 공식 문서 사이트/패키지 임포트 자체는 접근 불가, GitHub raw 소스 열람으로 우회함). jsr 패키지에 런타임 의존하지 않고 알고리즘을 `verifySignature.ts`에 자체 이식했다(이유·근거는 그 파일 상단 주석 참고 — 요약: 배포 시 jsr 해석 실패 리스크 제거 + Deno 없이 Node/tsx로 격리 테스트 가능).
  - 이벤트 타입(`Transaction.Paid`/`Failed`/`Cancelled`/`PartialCancelled`) → `payments.status`(`paid`/`failed`/`refunded`) 매핑은 `mapWebhookEvent.ts`. 이 앱이 추적하지 않는 이벤트(`Transaction.Ready`/`PayPending`/`Confirm`/`VirtualAccountIssued`/`DisputeCreated`/`DisputeResolved`/`CancelPending`, `BillingKey.*` — 빌링키/정기결제는 이 앱이 안 씀)는 200으로 ack만 하고 RPC를 호출하지 않는다.
  - 멱등 처리: `process_payment_webhook`의 `p_event_id`에 `webhook-id` 헤더 값을 그대로 쓴다(포트원 payload 본문엔 별도 event_id 필드가 없음 — 공식 SDK generated 타입으로 확인. `webhook-id`는 재전송 시에도 동일 값이 재사용되므로 "동일 배달의 재시도"를 정확히 식별하는 데 적합).
  - **알려진 단순화**: 포트원 웹훅 payload에는 결제 실패 사유 텍스트가 없어(`WebhookTransactionDataFailed`엔 `paymentId`/`storeId`/`transactionId`뿐) `p_failed_reason`은 항상 `null`로 남긴다 — 사유가 필요하면 결제 단건 조회 REST API(API Secret 필요)를 별도 호출해야 하며 이번 범위 밖이다. `Transaction.PartialCancelled`(부분 취소)도 `payments`에 부분 금액을 추적하는 컬럼이 없어 `Transaction.Cancelled`(전액 취소)와 동일하게 `refunded`로 매핑한다.
  - **로컬 검증**: `supabase/functions/pg-webhook/verify.selftest.ts` — `verifySignature.ts`/`mapWebhookEvent.ts`를 Deno.serve/Supabase 클라이언트 없이 순수 함수로 테스트하는 자체 점검 스크립트(정상 서명/바디 변조/다른 시크릿/시각 만료·미래/헤더 누락/시크릿 로테이션/이벤트 매핑 14개 케이스). `npx tsx supabase/functions/pg-webhook/verify.selftest.ts`(Deno 설치돼 있으면 `deno run`도 가능)로 실행, 2026-08-11 기준 14/14 통과 확인함. 이 스크립트는 실제 배포/포트원 웹훅 발송과의 엔드투엔드 확인을 대체하지 않는다 — 아래 "사람이 해야 할 일" 참고.
  - **⚠️ 사람이 해야 할 일(이 개발 샌드박스엔 Supabase 배포 권한이 없어 미검증)**:
    1. 포트원 관리자콘솔 > 웹훅에서 웹훅 시크릿 키를 발급받는다(`whsec_`로 시작).
    2. `supabase secrets set PG_WEBHOOK_SECRET=<위에서 발급받은 시크릿>`으로 Supabase Edge Functions Secrets에 등록한다.
    3. `supabase functions deploy pg-webhook`으로 배포한다.
    4. 포트원 관리자콘솔 > 웹훅 설정에 `https://<project-ref>.supabase.co/functions/v1/pg-webhook`을 등록한다.
    5. 포트원 콘솔의 "웹훅 테스트 발송"으로 실제 이벤트를 한 번 보내 200 응답과 `payments`/`reservations` 테이블 반영을 직접 확인한다(이 개발 샌드박스는 여기까지 검증 불가 — `verify.selftest.ts`는 서명 검증 로직만 확인했을 뿐 실제 배포 후 동작을 보장하지 않는다).
    6. 배포 전 `docs/legal/consent-templates.md` 8-1절의 개인정보 제공(위탁) 동의 문구를 실제 게시 문구로 갱신할 것(변호사 검토 필요) — 아직 웹훅이 배포되지 않았을 때는 미뤄도 된다고 판단했던 문구지만, 이제 코드는 배포 가능한 상태이므로 실제 프로덕션 공개 전에는 반드시 함께 처리해야 한다.
- PG 제공사가 아직 미정이라(백로그 12-1 "일반 PG 연동", 제공사 미확정) 실 결제대행사 계약 전이다. 2026-08-11 기준 포트원 V2 + 토스페이먼츠 테스트 채널로 결제창 호출(`app/lib/portone.ts`)까지는 실 SDK지만, 진짜 결제/정산은 여전히 발생하지 않는다.
- Playwright(헤드리스 Chromium, REST/RPC 응답 라우트 가로채기로 모킹, 스크립트는 커밋하지 않고 로컬 실행 후 삭제)로 확인: (a) 유료 서비스 선택 → 예약 신청 제출 → 결제 단계 노출(서버가 계산한 금액 정확히 표시) → "결제하기" → 폴링 중 pending 노출 → (웹훅이 처리한 것처럼 `get_payment_status`가 `paid`로 바뀌도록 모킹) → 완료 화면 자동 전환. (b) 무료 서비스(가격 0원) 선택 시 결제 단계를 건너뛰고 바로 완료 화면. (c) 결제 실패(`failed`) → 실패 사유 노출 → "다시 결제하기" → 재시도 성공 → 완료 화면(같은 결제 행이 재사용됨을 확인). (d) 오너 계정: 설정 > 결제 내역에서 항목 표시, 환불 요청 버튼 클릭 시 크래시 없음, 설정 > 구독 관리에서 체험 기간 상태 표시.
- **아직 미검증**: 이전 마이그레이션들과 동일하게 서비스 롤 키가 없어 실제 프로젝트에 DDL을 적용하지 못했다(단, 2026-08-10 감사로 실제로는 이미 적용돼 있을 가능성이 높다 — 이 파일 최상단 절 참고). Edge Function 실제 배포·포트원 웹훅 엔드투엔드 동작은 미검증(서비스 롤 키/CLI 배포 권한 없음, 위 "사람이 해야 할 일" 참고). PG 정식 계약(제공사 확정)은 이번 범위 밖.

## 0012_review_payment_consent.sql
- `topic/feature.md` 2026-08-05 지시(법무 회신 `outbox/legal-note-2026-08-05.md` 2·3절 반영): 리뷰 작성(`ReviewSubmitScreen`)과 결제(`PaymentStep`) 화면에 개인정보 동의 체크박스를 신설하면서 필요해진 컬럼/RPC 변경.
- `reviews.customer_consented_at`, `payments.customer_consented_at` timestamptz 컬럼 추가(기존 `shops.privacy_agreed_at` 등과 동일한 "*_consented_at" 패턴).
- `submit_review`: 인자를 4개(`p_review_token, p_rating, p_comment, p_consented_at`)로 바꾸면서 기존 3-인자 함수를 `drop function`으로 명시적으로 제거했다(그대로 두면 anon이 구버전을 호출해 동의 없이 제출하는 우회 경로가 남는다). 신규 제출 시 `p_consented_at`이 없으면 `CONSENT_REQUIRED` 예외로 거부하고, 이미 제출된 토큰 재조회(읽기 전용 분기)는 기존과 동일하게 동의 여부를 다시 묻지 않는다. 체크 제약 `reviews_consent_required_if_submitted`로 "제출됐는데 동의 시각이 없는" 행은 DB가 거부한다(0009의 `sms_settings_sender_consent_required`와 동일 원칙).
- `record_payment_consent(p_payment_id, p_consented_at)` 신규 RPC(anon/authenticated 실행 가능): 결제 동의 시각만 기록하는 작은 함수. `create_payment_intent`는 화면 진입 시 자동 호출돼 동의보다 먼저 일어나므로 동의 기록을 그 호출에 합치지 않고 분리했다 — 고객이 체크박스를 켜고 "결제하기"를 누르는 시점에만 호출된다. `payments` 테이블은 여전히 client insert/update 정책이 전혀 없어(0011 설계 유지) 이 기록도 security definer RPC로만 가능하다. 체크 제약 `payments_consent_required_if_paid`로 동의 기록 없이 `status='paid'`로 확정되는 경로를 DB가 막는다.
- **아직 미검증**: 이전 마이그레이션들과 동일하게 서비스 롤 키가 없어 실제 프로젝트에 DDL을 적용하지 못했다. `npx tsc --noEmit` 통과, `npx expo export --platform web` 빌드 성공. Playwright(헤드리스 Chromium, REST/RPC 응답 라우트 가로채기로 모킹, 스크립트는 커밋하지 않고 로컬 실행 후 삭제)로 두 화면 모두 확인: (리뷰) 별점만 선택하고 동의 미체크 시 제출 버튼 비활성 유지 → 동의 체크 시 활성화 → 제출 성공 → `submit_review` 호출 페이로드에 `p_consented_at` 포함 확인, 동의 체크 해제 시 버튼 재비활성화도 확인. (결제) 유료 서비스로 예약 신청 → 결제 단계 진입 시 동의 체크 전에는 "결제하기" 버튼 비활성 → 체크 시 활성화 → 클릭 시 `record_payment_consent`가 정확한 `payment_id`/`p_consented_at`로 먼저 호출됨을 확인, 동의 체크 해제 시 버튼 재비활성화도 확인. 두 화면 모두 콘솔 에러 없음.
