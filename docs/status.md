# 사내 현황판 (인덱스)

2026-07-30부로 이 파일에는 더 이상 직접 기록하지 않습니다. 모든 부서 Routine이 이 파일 하나의 끝에 동시에 줄을 추가하다 보니, 서로 다른 부서가 같은 날 작업해도 내용이 안 겹치는데 병합 시 기계적으로 충돌이 나는 일이 반복됐습니다 (2026-07-27~30 사이 PR #3, #6, #8, #9, #17에서 매번 발생). 그래서 부서별 파일로 분리했습니다.

각 부서는 자신의 파일에만 기록합니다:

- 개발: [`docs/status/dev.md`](status/dev.md)
- 디자인: [`docs/status/design.md`](status/design.md)
- 운영: [`docs/status/ops.md`](status/ops.md)
- 법무: [`docs/status/legal.md`](status/legal.md)
- 마케팅: [`docs/status/marketing.md`](status/marketing.md)
- 재무: [`docs/status/finance.md`](status/finance.md)
- 콘텐츠: [`docs/status/content.md`](status/content.md)

각 파일의 기록 형식과 규칙(작업 시작 시 읽기, 종료 시 한 줄 추가, 기존 줄 삭제 금지)은 이전과 동일합니다. 여러 부서의 오늘 기록을 한 번에 확인해야 한다면 `docs/status/` 아래 파일들을 함께 열어 날짜순으로 보면 됩니다.

2026-07-30 이전의 통합 기록은 git 히스토리에서 이 파일의 이전 버전을 확인하세요 (`git log -p -- docs/status.md`).
