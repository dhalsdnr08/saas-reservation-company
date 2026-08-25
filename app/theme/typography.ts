// docs/design-system.md 2절 타이포그래피 스케일 그대로 이식.
//
// 2026-08-26 전면 교체: "사장님 화면 (타임라인).dc.html" 시안 실측값으로 스케일을 다시 잡고
// (display 25→20, title 19→16, body 15→14 — label/caption/micro는 실측값이 기존과 동일해 유지),
// Pretendard 폰트를 굵기별로 매핑한다. fontWeight 필드는 이전과 동일하게 유지한다 — 이 프로젝트는
// 굵기별로 별도 family 이름을 쓰는 "alternative" 정적 폰트 파일을 쓰므로(App.tsx의 useFonts 참고)
// fontFamily와 fontWeight를 함께 둬도 Android에서 굵기 변형을 잘못 찾는 문제가 생기지 않는다.
export const typography = {
  display: { fontSize: 20, fontWeight: '700', letterSpacing: -0.3, fontFamily: 'Pretendard-Bold' },
  title: { fontSize: 16, fontWeight: '700', fontFamily: 'Pretendard-Bold' },
  label: { fontSize: 14, fontWeight: '600', fontFamily: 'Pretendard-SemiBold' },
  body: { fontSize: 14, fontWeight: '400', fontFamily: 'Pretendard-Regular' },
  caption: { fontSize: 12, fontWeight: '400', fontFamily: 'Pretendard-Regular' },
  micro: { fontSize: 11, fontWeight: '400', fontFamily: 'Pretendard-Regular' },
} as const;

// 위 스케일에 기본 매핑되지 않은 굵기(Medium/500)까지 포함해 개별 컴포넌트에서 필요할 때 직접
// 쓸 수 있도록 family 이름을 노출한다. App.tsx의 useFonts가 로드하는 4개 굵기와 반드시 일치해야 한다.
export const fontFamily = {
  regular: 'Pretendard-Regular',
  medium: 'Pretendard-Medium',
  semiBold: 'Pretendard-SemiBold',
  bold: 'Pretendard-Bold',
} as const;
