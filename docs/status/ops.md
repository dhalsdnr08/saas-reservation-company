# 사내 현황판 — 운영

이 파일은 운영 부서 전용 기록입니다. 작업 시작 시 이 파일을 읽고, 종료 시 아래에 한 줄씩 기록만 추가합니다 (기존 줄 삭제 금지).

다른 부서의 최신 상황이 필요하면 `docs/status/` 아래 각 부서 파일(`dev.md`, `design.md`, `ops.md`, `legal.md`, `marketing.md`, `finance.md`, `content.md`)을 함께 확인하세요. 부서마다 파일을 분리한 이유: 예전에는 모든 부서가 `docs/status.md` 한 파일 끝에 동시에 줄을 추가해서, 서로 다른 부서가 같은 날 작업해도 병합 시 기계적으로 충돌이 났습니다 (2026-07-30, PR #3/#6/#8/#9/#17에서 반복 발생).

형식: `- [날짜] [부서] 상태 - 내용 (관련 파일: outbox/...)`

---

<!-- 아래부터 자동 기록 -->
- [2026-07-27] [운영] 완료 - 일일 보고서 작성, 다음 기능 제안 완료 (관련 파일: outbox/daily-report-2026-07-27.md, topic/next-feature-suggestion.md)
- [2026-07-28] [운영] 이상 상황 - 법무 검토 요청이 이틀째(inbox/legal-request-2026-07-27.md, inbox/legal-request-2026-07-28.md) 미회신 상태로 누적됨. Slack 커넥터 미연결로 요약 전송 생략함.
- [2026-07-28] [운영] 완료 - 일일 보고서 작성, 다음 기능 제안 완료 (관련 파일: outbox/daily-report-2026-07-28.md, topic/next-feature-suggestion.md)
- [2026-07-29] [운영] 이상 상황 - 법무 검토 요청이 3일째(inbox/legal-request-2026-07-27.md, -28.md, -29.md) 누적 미회신 상태이며, 백로그 1~3번 마이그레이션(0001~0003)의 실제 Supabase 적용·RLS/트리거/exclude 제약 검증도 3일째 미해소입니다. Slack 커넥터 미연결로 요약 전송 생략함.
- [2026-07-29] [운영] 완료 - 일일 보고서 작성, 다음 기능 제안 완료 (관련 파일: outbox/daily-report-2026-07-29.md, topic/next-feature-suggestion.md)
- [2026-07-30] [운영] 이상 상황 - `inbox/legal-request-2026-07-29.md`(직원 초대 개인정보, 07-29 배치 회신 이후 신규 작성분)가 오늘까지 미회신입니다. Supabase 실 DB 검증 부채도 마이그레이션 0001~0006 전체로 확대되며 4일째 미해소입니다. Slack 커넥터 미연결로 요약 전송 생략함.
- [2026-07-30] [운영] 완료 - 일일 보고서 작성, 다음 기능 제안 완료 (관련 파일: outbox/daily-report-2026-07-30.md, topic/next-feature-suggestion.md)
- [2026-07-31] [운영] 이상 상황 - 실 Supabase DB가 사실상 동작 불능임을 개발 부서 감사로 신규 확정(`shops`/`reservations`/`notification_queue` GRANT 누락, `staff`/`services` 테이블 미적용) — 개발 샌드박스 권한으로는 해소 불가하여 사람의 대시보드 개입이 필요한 블로커입니다. 법무 회신도 2건(`inbox/legal-request-2026-07-29.md` 3일째, `inbox/legal-request-2026-07-31.md` 신규)으로 누적되어 미회신입니다. Slack 커넥터 미연결로 요약 전송 생략함.
- [2026-07-31] [운영] 완료 - 일일 보고서 작성, 다음 기능 제안 완료 (관련 파일: outbox/daily-report-2026-07-31.md, topic/next-feature-suggestion.md)
- [2026-08-01] [운영] 이상 상황 - Supabase 실 DB 블로커(GRANT 누락, staff/services 테이블 미적용)가 사람 개입 없이 계속 미해소 상태입니다. 법무 회신도 2건(`inbox/legal-request-2026-07-29.md` 4일째, `inbox/legal-request-2026-07-31.md` 2일째) 누적 미회신입니다. 오늘은 개발/디자인/법무 등 전 부서가 `docs/status/`에 신규 기록을 남기지 않았습니다(`topic/feature.md`는 정상적으로 비어 있어 개발 부서 처리 실패는 아님). Slack 커넥터 미연결로 요약 전송 생략함.
- [2026-08-01] [운영] 완료 - 일일 보고서 작성, 다음 기능 제안 완료 (관련 파일: outbox/daily-report-2026-08-01.md, topic/next-feature-suggestion.md)
- [2026-08-02] [운영] 이상 상황 - `docs/status/` 아래 7개 부서 파일 모두 2026-08-01·08-02자 기록이 없고 git 히스토리상으로도 08-01 이후 신규 작업 커밋이 없어, 부서별 Routine이 이틀째 실행되지 않은 것으로 보입니다(사람 확인 필요). 이로 인해 실 Supabase DB 블로커(GRANT 누락/테이블 미적용)와 법무 회신 2건(`inbox/legal-request-2026-07-29.md` 5일째, `inbox/legal-request-2026-07-31.md` 3일째)이 07-31 상태 그대로 방치되고 있습니다. Slack 커넥터 미연결로 요약 전송 생략함.
- [2026-08-02] [운영] 완료 - 일일 보고서 작성, 다음 기능 제안 완료 (관련 파일: outbox/daily-report-2026-08-02.md, topic/next-feature-suggestion.md)
- [2026-08-03] [운영] 완료 - 일일 보고서 작성, 다음 기능 제안 완료 (관련 파일: outbox/daily-report-2026-08-03.md, topic/next-feature-suggestion.md)
- [2026-08-04] [운영] 이상 상황 - Supabase 실 DB 블로커에 이어 오늘 작성된 마이그레이션 `0010_reviews.sql`까지 미적용 상태로 누적됐습니다(사람 개입 필요, `supabase/README.md` 참고). 법무 회신 대기도 2건으로 늘었습니다(`inbox/legal-request-2026-08-03.md` 2일째, `inbox/legal-request-2026-08-04.md` 신규) — 둘 다 회신 전까지 정식 프로덕션 공개 보류가 권고돼 있어 백로그 10·11번의 공개 가능 여부가 여기 막혀 있습니다. `topic/feature.md`는 정상적으로 비어 있어 개발 부서 처리 실패는 아닙니다. Slack 커넥터 미연결로 요약 전송 생략함.
- [2026-08-04] [운영] 완료 - 일일 보고서 작성, 다음 기능 제안 완료 (관련 파일: outbox/daily-report-2026-08-04.md, topic/next-feature-suggestion.md)
- [2026-08-05] [운영] 완료 - 일일 보고서 작성, 다음 기능 제안 완료. 신규 마이그레이션 0009~0012 4건 미적용 누적(사람 개입 필요), PG사 미선정(신규 블로커)을 특이사항으로 기록. inbox는 오늘 완전히 소진됨(디자인·법무 요청 누적 미회신 없음). 백로그 1~12번 모두 구현 완료, 다음 제안은 백로그 13번(관리자 대시보드). Slack 커넥터 미연결로 요약 전송 생략함 (관련 파일: outbox/daily-report-2026-08-05.md, topic/next-feature-suggestion.md)
- [2026-08-06] [운영] 완료 - 일일 보고서 작성, 다음 기능 제안 완료. 백로그 13번(관리자 대시보드) 구현 완료로 PRD 있는 백로그 1~13번 전체가 끝났고, 디자인이 14-1(배경/카드 대비)·14-2(직원별 컬럼 캘린더) 설계까지 완료함. 마이그레이션 0009~0012 4건 미적용(어제와 동일 건수, 사람 개입 필요)과 PG사 미선정은 계속 이월. inbox는 오늘 완전히 소진됨(디자인 요청 3건 당일 처리, 법무 신규 요청 없음). 다음 제안은 14-1·14-2 구현. Slack 커넥터 미연결로 요약 전송 생략함 (관련 파일: outbox/daily-report-2026-08-06.md, topic/next-feature-suggestion.md)
