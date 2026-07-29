# 오늘의 개발 주제

여기에 오늘 개발 부서가 작업할 기능을 적어주세요. 비워두면 백로그(`docs/product-spec.md`) 또는 운영 부서가 제안한 `topic/next-feature-suggestion.md`를 따라갑니다.

## 오늘 기능

0순위(먼저 처리): App.tsx의 샵 조회 로직 버그 수정. 현재 샵이 없을 때(신규 사용자, 정상 케이스)와 실제 조회 에러를 구분하지 못해 둘 다 에러 화면("샵 정보를 불러오지 못했습니다")으로 처리되고 있음. 조회 결과가 없으면 에러 화면 대신 온보딩 화면(ShopOnboardingScreen)으로 자동 전환되도록 수정하고, 실제 네트워크/권한 에러일 때만 에러 화면을 보여주도록 분기 처리.

이어서 아래 작업 진행:

outbox/legal-note-2026-07-29.md의 공통 권고사항(5번) 반영:

1. DB 마이그레이션 추가:
    - shops: privacy_agreed_at timestamptz, terms_agreed_at timestamptz
    - reservations: customer_consent_source text (check: 'operator_entry' 또는 'self_service'), customer_consented_at timestamptz

2. 온보딩 화면(ShopOnboardingScreen)에 개인정보 수집 동의 체크박스 추가 — legal-note 3번 섹션의 예시 문구 사용, 미동의 시 제출 버튼 비활성화

3. 고객용 예약 신청 화면(CustomerReservationRequestScreen)에도 동일하게 동의 체크박스 추가 — legal-note 4번 섹션 문구 사용

4. 예약 캘린더 화면(운영자 대리입력)에 memo 필드 위에 "민감정보(건강정보 등)는 입력하지 마세요" 안내 문구만 추가 (기능 변경 없음)

5. 동의 문구는 한 곳(docs/legal/consent-templates.md 신규 생성)에 모아 관리하고, 화면에서는 그 파일을 참조

완료되면 docs/status.md에 어떤 컬럼/문구를 넣었는지 정확히 기록해줘.

## 참고사항 (선택)

* 우선순위/제약: 예) 이번 주 안에 예약 캘린더까지는 봐야 함
