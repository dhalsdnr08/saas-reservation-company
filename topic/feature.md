# 오늘의 개발 주제

여기에 오늘 개발 부서가 작업할 기능을 적어주세요. 비워두면 백로그(`docs/product-spec.md`) 또는 운영 부서가 제안한 `topic/next-feature-suggestion.md`를 따라갑니다.

## 오늘 기능
법무 회신(outbox/legal-note-2026-08-05.md, docs/legal/consent-templates.md 7·8절) 반영:

1. 리뷰 작성 화면(ReviewSubmitScreen)에 개인정보 수집·이용 동의 체크박스 추가 
   (consent-templates.md 7절 문구 사용, 미동의 시 제출 버튼 비활성화)

2. 결제 화면(PaymentStep)에 개인정보(이름/전화번호) PG사 제3자 제공 동의 체크박스 추가 
   (consent-templates.md 8절 문구 사용, 미동의 시 결제 시작 불가)

3. 두 기능 모두 동의 시각을 기록할 컬럼을 마이그레이션으로 추가 
   (기존 shops/reservations/staff 패턴과 동일하게 *_consented_at 형태)

이 작업 완료 전까지는 백로그 13번(대시보드) 등 새 기능 착수하지 말고 이 동의 체크박스 
작업을 최우선으로 진행해주세요.

## 참고사항 (선택)

* 우선순위/제약: 예) 이번 주 안에 예약 캘린더까지는 봐야 함
