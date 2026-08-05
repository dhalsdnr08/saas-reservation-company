# 일일 보고서 — 2026-08-05

작성: 운영 부서 (`departments/ops/SKILL.md` 원칙에 따라 `docs/status/` 7개 부서 파일의 2026-08-05자 기록을 취합)

---

## 특이사항 (상단 요약)

1. **Supabase 실 DB 마이그레이션 4건 누적 미적용 (사람 개입 필요)** — 0009(문자 자동발송 설정, 08-03 작성)·0010(리뷰/평점, 08-04 작성)·0011(결제 연동, 08-05 신규)·0012(리뷰·결제 동의 컬럼, 08-05 신규)가 실 프로젝트에 미적용 상태입니다(0001~0008은 08-03에 사람이 적용해 해소 확인됨). 사람이 Supabase 대시보드 SQL Editor에서 0009→0012 순서대로 적용해야 하며, 0011은 Edge Function(`supabase/functions/pg-webhook`) 배포와 `PG_WEBHOOK_SECRET` 시크릿 설정, 실제 PG사 웹훅 URL 등록까지 추가로 필요합니다(`supabase/README.md` 참고).
2. **PG(결제대행사) 미선정** — 백로그 12번(결제 연동) 스키마·화면·웹훅 검증 로직은 1차 구현됐으나, 실제 PG 사업자가 아직 정해지지 않아 `app/lib/mockPg.ts`가 자리표시자 체크아웃 URL을 사용 중입니다. 사람의 PG사 선정·계약이 선행돼야 실제 결제 흐름을 검증할 수 있습니다.
3. **inbox 완전 소진** — 오늘 접수된 디자인 요청 1건(`design-request-2026-08-05.md`, 결제 화면 3종)과 법무 요청 3건(SMS 발신자정보·리뷰·결제, `legal-request-2026-08-0{3,4,5}.md`)이 모두 당일 회신·처리되어 `inbox/`가 완전히 비었습니다. 누적 미회신 없음.
4. `topic/feature.md` 정상적으로 비어 있음 — 개발 부서 처리 실패 아님.
5. 마케팅/재무/콘텐츠 3개 부서는 오늘도 기록 없음(제품이 아직 출시 전 단계라 활동 없는 것으로 추정, 08-05 기준 최초 실행 이후 한 번도 기록이 없었음 — 사람 확인 필요할 수 있음).

---

## 부서별 요약

### 개발 (`docs/status/dev.md`)
- **완료** — 열린 PR 없음 확인 후 착수. 백로그 12번 "결제 연동" 1차 구현(미검증): `payments`/`shop_subscriptions` 테이블, `create_payment_intent`/`get_payment_status`/`request_refund` RPC(금액은 서버가 `services.price`에서 직접 계산, 클라이언트 금액 불신), 결제 확정은 `process_payment_webhook` 하나뿐이며 service_role 전용(anon/authenticated grant 없음) — 클라이언트가 결제 성공을 자칭 불가. Edge Function `pg-webhook`이 HMAC 서명 검증 후 유일한 호출 경로. 고객 예약 신청 플로우에 결제 단계(`PaymentStep`) 추가, 오너 전용 `PaymentHistoryScreen`/`SubscriptionScreen` 신규. Playwright 5개 시나리오 확인, 실 DB 적용은 미검증(마이그레이션 0011).
- **완료** — 법무 회신(`outbox/legal-note-2026-08-05.md` 2·3절) 반영: 리뷰 작성 화면·결제 화면에 개인정보 동의 체크박스 추가, 서버 측 강제(신규 RPC 인자/체크 제약)까지 완료. Playwright 10개 체크 전부 통과. 마이그레이션 0012 실 DB 적용은 미검증.
- 법무/디자인 신규 요청 각 1건 남김(결제 관련) — 둘 다 오늘 안에 회신·처리됨(아래 법무/디자인 항목 참고).

### 디자인 (`docs/status/design.md`)
- **완료** — 결제 연동 화면 3종(`PaymentStep`/`PaymentHistoryScreen`/`SubscriptionScreen`) 디자인 리뷰 완료. 결제 대기 상태 UX 모순 발견·수정 권고(`docs/design-system.md` 4-7절 신설), 상태 배지 색 기준 재정립(`refunded`→neutral 정정, `expired`→danger 정정), 설정 메뉴 "매출/정산" 섹션 분리 승인. `inbox/done/`으로 처리 완료.

### 법무 (`docs/status/legal.md`)
- **완료** — 누적 회신 대기 3건(SMS 발신자정보, 리뷰/평점, 결제) 일괄 회신. SMS는 예약 동의 범위 내로 확인, 리뷰는 코멘트 공개가 별도 목적이라 동의 체크박스 신설 권고, 결제는 PG사 제3자 제공 동의 체크박스 신설 권고 + 환불정책 베이스라인 + 전자상거래법 표준 고지 체크리스트 제공. `docs/legal/consent-templates.md` 6절 수정·7/8절 신설. 통신판매업 신고 대상 여부는 PG 계약 시점에 별도 확인 필요 항목으로 남김. 실제 법률 자문 아님(서비스 출시 전 변호사 정식 검토 필수) 원칙 재확인.

### 운영 (`docs/status/ops.md`)
- 금일(2026-08-05) 일일 보고서 작성 및 다음 기능 제안 진행 중(본 문서).

### 마케팅 / 재무 / 콘텐츠
- 기록 없음(최초 실행 이후 누적).

---

## 지난 블로커 해소 현황 (참고)
- Supabase GRANT 누락 블로커(0001~0008)는 08-03에 사람이 실 프로젝트에 적용해 해소 확인됨. 이후 0009(08-03 작성)부터 다시 미적용 상태가 누적되고 있어 위 특이사항 1번으로 재기록함.
