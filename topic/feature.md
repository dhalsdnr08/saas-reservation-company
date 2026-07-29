# 오늘의 개발 주제

여기에 오늘 개발 부서가 작업할 기능을 적어주세요. 비워두면 백로그(`docs/product-spec.md`) 또는 운영 부서가 제안한 `topic/next-feature-suggestion.md`를 따라갑니다.

## 오늘 기능

docs/design-system.md 기준으로 기존 3개 화면(ShopOnboardingScreen, ReservationCalendarScreen, CustomerReservationRequestScreen) 스타일 전체 리팩토링.

- 컬러 팔레트, 타이포그래피, 간격 시스템, 버튼/입력창/카드/체크박스/배지 스타일을 docs/design-system.md에 정의된 토큰 그대로 적용
- 기능/로직은 변경하지 말고 스타일(StyleSheet)만 교체
- 재사용 가능하도록 공통 스타일/컴포넌트는 app/theme/ 또는 app/components/ 같은 공용 위치로 분리
- 완료 후 웹 export 빌드로 실제 렌더링 확인

## 참고사항 (선택)

* 우선순위/제약: 예) 이번 주 안에 예약 캘린더까지는 봐야 함