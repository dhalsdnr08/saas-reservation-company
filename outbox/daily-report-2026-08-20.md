# 일일 보고서 — 2026-08-20

## 상태 요약
열린 PR 없음 확인 후 진행(`list_pull_requests` state=open → 0건). 오늘도 신규 자율 백로그 착수는 없었지만(14-6 QA 게이트 유지), 개발 부서가 읽기 전용 재검증 중 **15일째 이월되던 `pg-webhook` 배포 상태에 변화가 있음을 발견**했습니다 — 함수 자체는 배포된 것으로 보이나 새로운 블로커(JWT 검증 활성화)가 실제 웹훅 수신을 막고 있습니다. `topic/feature.md`도 정상적으로 비어 있어 개발 부서 처리 실패는 아닙니다.

## 부서별 현황

### 개발 — 완료 (코드 변경 없음, 중요 발견 있음) ⚠️
`topic/feature.md`가 비어있고 `topic/next-feature-suggestion.md`(08-19 작성분)도 "신규 착수 없음, 회귀 재검증만" 상태라 원칙대로 신규 백로그는 착수하지 않고 회귀 재검증만 수행함.
- **재검증 1 — `pg-webhook` 배포 상태(읽기 전용) — 상태 변화 발견**: `GET .../functions/v1/pg-webhook`가 15일간의 `404 NOT_FOUND`에서 `401`(`sb-error-code: UNAUTHORIZED_NO_AUTH_HEADER`)로 바뀜. apikey/Authorization 헤더를 실으면 `405 Method Not Allowed`로 응답이 바뀌어 실제 함수 코드(`index.ts`)까지 도달함을 확인 — **함수 자체는 배포된 것으로 보임**(08-19 이후 사람이 배포 작업을 진행한 것으로 추정, 개발 샌드박스는 배포 권한이 없어 이 세션이 배포하지 않음).
- **그러나 새 블로커**: 실제 포트원 웹훅과 동일한 헤더 구성(`webhook-id`/`webhook-timestamp`/`webhook-signature`만 있고 Supabase `apikey`/`Authorization` 없음)으로 `POST`를 보내면 여전히 `401 UNAUTHORIZED_NO_AUTH_HEADER`로 게이트웨이 단계에서 거부됨. `pg-webhook/index.ts`는 애초에 Supabase JWT를 요구하지 않고 저 3개 커스텀 헤더만으로 서명을 검증하도록 작성돼 있으므로, 프로젝트 기본값인 Edge Function JWT 검증(`verify_jwt`)이 이 함수에도 켜진 채 배포된 것으로 보임(레포에 `supabase/config.toml`이 없어 배포본 반영 여부는 샌드박스에서 확인 불가). 이 상태로는 실제 결제 확정이 여전히 동작하지 않음.
- **재검증 2 — 코드 회귀**: `npx tsc --noEmit` 통과, `verify.selftest.ts` 14/14 PASS — 신규 회귀 없음.
- `docs/product-spec.md` 12번 항목과 `topic/next-feature-suggestion.md` 우선순위 1을 이 발견에 맞게 갱신 완료.

### 디자인 — 대기 (신규 설계 없음, 08-19 최신 기록 기준)
병합 대기 PR 없음 확인 후 착수. `inbox/`에 신규 `design-request-*.md` 없음. 백로그 14-1~14-5·15번 전부 설계 완료 상태이며, 14-6(전체 화면 실사용 QA, 사람 개입 필요)이 여전히 미해소라 15번 이후 신규 백로그 추가가 원칙상 금지된 상태(예외 승인 없음)라 선제 설계할 항목 없음. (디자인 부서의 오늘 자 기록은 아직 main에 병합되지 않았을 수 있음 — `docs/status/design.md` 최신 날짜 기준 08-19까지 확인.)

### 운영 — 완료 (본 보고서)

### 법무 — 신규 기록 없음
최신 기록은 2026-08-11(포트원 V2 전환 관련 회신, 처리 완료). 신규 검토 요청 없음.

### 마케팅 / 재무 / 콘텐츠 — 활동 이력 없음
세 부서 모두 활동 이력 자체가 없는 상태가 지속 중(신규 이상 아님).

## 특이사항
**`pg-webhook` 배포 상태 변화(신규, 08-20 발견)** — 15일 만에 `404`에서 `401`로 바뀌어 함수 자체는 배포된 것으로 보이나, 실제 결제 확정은 여전히 동작하지 않음(JWT 검증 미비활성화). 아래 우선순위 1 참고.

## 사람 개입 필요 항목
1. **`pg-webhook` JWT 검증 비활성화 필요 (갱신됨)** — Supabase 대시보드 > Edge Functions > `pg-webhook`에서 "Enforce JWT Verification"을 끄거나 `supabase functions deploy pg-webhook --no-verify-jwt`로 재배포. 이후 (아직 안 했다면) 포트원 웹훅 시크릿 발급 → `PG_WEBHOOK_SECRET` 설정, 포트원 콘솔에 웹훅 URL 등록, "웹훅 테스트 발송"으로 실제 200 응답과 `payments`/`reservations` 반영 확인(체크리스트: `supabase/README.md`).
2. **백로그 14-6 전체 화면 실사용 QA** — Mac 시뮬레이터/실기기 필요.
3. **PG(토스페이먼츠) 정식 계약 체결** — 현재 테스트 채널 단계.

## 다음 개발 제안
`topic/next-feature-suggestion.md` 참고 — 신규 기능 착수 없이 위 우선순위 1(신규 갱신, 최우선)~3(모두 사람 개입 필요) 해소 대기, 해소되는 즉시 14-6 QA 완료 여부에 따라 15번 이후 백로그 재개 검토.

Slack 커넥터 미연결(`ListConnectors` 확인, 결과 0건)로 요약 전송 생략함.
