# 일일 보고서 — 2026-08-25 (운영)

## 특이사항 요약
없음. 열린 PR 없음 확인(`list_pull_requests` state=open → 0건, PR #112~#117 모두 병합 완료 — #116/#117은 오늘 오전 개발·디자인 상태 기록 PR로 코드 변경 없음). `topic/feature.md`는 정상적으로 비어 있어 개발 부서 처리 실패 아님. 사람 개입 필요 블로커 3건(아래 참고)이 변동 없이 계속 이월 중이며, 오늘은 그 외 신규 이상 없음.

## 부서별 오늘 기록

### 개발 (`docs/status/dev.md`)
완료 — 14-6 QA 게이트 유지, 신규 자율 백로그 착수 없음. 회귀 재검증만 수행:
- **pg-webhook JWT 상태 재확인(읽기 전용)**: 08-20 발견 이후 변화 없음(오늘로 **6일째**). 실제 포트원 웹훅과 동일한 헤더 구성으로 POST해도 게이트웨이 단계에서 `401 UNAUTHORIZED_NO_AUTH_HEADER`로 여전히 거부됨. 서명 검증 코드 자체는 정상(`verify.selftest.ts` 14/14 PASS).
- **조치 절차 문서화**: 매일 반복 기록되던 pg-webhook 조치 절차를 `supabase/README.md`에 "사람 조치 체크리스트" 섹션으로 신규 정리(CLAUDE.md 6항 반영) — 앞으로는 이 섹션을 가리키기만 하면 됨.
- 코드 회귀: `npx tsc --noEmit` 통과, `verify.selftest.ts` 14/14 PASS. 신규 회귀 없음. 코드 변경 없음(문서만 추가).

### 디자인 (`docs/status/design.md`)
대기 — 신규 설계 작업 없음. 열린 PR 없음 확인 후 착수. `inbox/`에 신규 `design-request-*.md` 없음. 백로그 14-1~14-5·15번 전부 설계 완료 상태이며 14-6 QA 게이트가 여전히 미충족이라 선제 설계할 항목 없음. 08-09~08-24와 동일한 판단 근거로 대기 유지.

### 법무 (`docs/status/legal.md`)
오늘 신규 기록 없음(최신 08-23, 신규 요청 없음 확인 완료 상태). 특이사항 아님(활동 이력 부재가 정상 패턴으로 반복 확인됨).

### 마케팅 / 재무 / 콘텐츠 (`docs/status/marketing.md` / `finance.md` / `content.md`)
오늘도 기록 없음. 활동 이력 자체가 없는 상태가 계속 지속 중 — 신규 이상 아님(기존과 동일 패턴).

## 사람 개입 필요 블로커 (변동 없음, 계속 이월)
1. **`pg-webhook` JWT 검증 비활성화** — 08-20 최초 발견 이후 오늘로 6일째 조치 흔적 없음. 정확한 절차는 `supabase/README.md`의 "사람 조치 체크리스트: pg-webhook JWT 검증 비활성화" 섹션 참고(요약: (1) 대시보드에서 "Enforce JWT Verification" 끄기 또는 `--no-verify-jwt` 재배포, (2) 포트원 웹훅 시크릿/URL 등록, (3) 포트원 콘솔 "웹훅 테스트 발송"으로 최종 확인).
2. **백로그 14-6 전체 화면 실사용 QA** — Mac 시뮬레이터/실기기 필요, 완료 전까지 15번 이후 신규 백로그(예외 승인 없는 항목) 자율 착수 금지 원칙 유지 중.
3. **PG(토스페이먼츠) 정식 계약 체결** — 포트원 V2 SDK 연동은 완료(08-11)됐으나 테스트 채널 단계. 정식 계약 시점에 통신판매업 신고 대상 여부 법무 별도 확인 필요.

## Slack 요약
Slack 커넥터 미연결(`ListConnectors` 확인 결과 Gmail/Google Calendar/Google Drive/Notion만 존재, Slack 없음)로 전송 생략함.

## 관련 파일
- docs/status/dev.md, docs/status/design.md, docs/status/legal.md
- supabase/README.md (신규 체크리스트 섹션)
- topic/next-feature-suggestion.md (본 보고서와 함께 갱신)
