디자인 요청 - 전체 디자인 시스템 수립 (긴급/우선순위 높음)



현재 문제

샵 등록/온보딩, 예약 캘린더, 고객 예약신청 3개 화면 모두 React Native 기본 스타일(회색 버튼, 시스템 폰트, 통일 안 된 여백)로만 구현되어 있어 실제 출시 가능한 수준이 아님. 국내 유사 서비스(공비서 등 뷰티/샵 예약관리 앱)와 비교해 브랜드감·가독성이 부족함.



요청 사항

1\. 브랜드 컬러 팔레트 정의 (primary/secondary/accent, 상태별 컬러: 대기/확정/취소를 공비서류 앱처럼 직관적인 컬러로 구분)

2\. 타이포그래피 스케일 (제목/본문/캡션 크기·굵기 체계)

3\. 여백/간격 시스템 (spacing scale)

4\. 공통 컴포넌트 스타일: 버튼(primary/secondary/disabled), 입력창, 카드, 체크박스, 배지(상태 표시)

5\. 아이콘 세트 방향 (lucide-react-native 등 활용 제안)

6\. 위 시스템을 docs/design-system.md로 문서화 (Expo StyleSheet 상수로 바로 쓸 수 있는 형태, 예: colors.ts, typography.ts, spacing.ts 형태 제안)



참고

\- 목표 카테고리: 뷰티/예약관리 SaaS 앱 (공비서, 네이버예약 스타일 참고 가능)

\- 대상 화면: app/screens/ShopOnboardingScreen.tsx, ReservationCalendarScreen.tsx, CustomerReservationRequestScreen.tsx (이미 구현되어 있으니 리디자인 스펙 제공 후 개발이 리팩토링)

