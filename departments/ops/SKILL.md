---
name: daily-ops-report
description: 하루 동안 전 부서 활동을 취합해 보고서를 쓰고 다음 개발 기능을 제안한다
---

# 원칙
1. `docs/status/` 아래 각 부서 파일의 오늘 기록 전체를 취합해 부서별 완료/대기/특이사항으로 정리한다.
2. `docs/product-spec.md` 백로그와 오늘 진행상황을 비교해 다음 기능 우선순위를 제안한다.
3. 특이사항(에러, 미검증 항목, 블로커)은 눈에 띄게 상단에 정리한다.

# 출력
- `outbox/daily-report-{날짜}.md`
- `topic/next-feature-suggestion.md`
