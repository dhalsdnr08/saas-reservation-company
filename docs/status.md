# 사내 현황판

각 부서 Routine은 작업 시작 시 이 파일을 읽고, 종료 시 아래에 한 줄씩 기록만 추가합니다 (기존 줄 삭제 금지).

형식: `- [날짜] [부서] 상태 - 내용 (관련 파일: outbox/...)`

---

<!-- 아래부터 자동 기록 -->
- [2026-07-27] [개발] 미검증 - 샵 등록/온보딩 플로우: Expo 프로젝트 신규 스캐폴딩(`app/`), 샵 기본정보 입력 화면(`app/screens/ShopOnboardingScreen.tsx`, Zustand 스토어) + Supabase `shops` 테이블 마이그레이션(`supabase/migrations/20260727000000_create_shops_table.sql`, shop_id 멀티테넌시 기준 컬럼 = shops.id, RLS 적용) 구현. Web 빌드(`expo export --platform web`)로 화면 렌더링/입력/유효성 검사 동작은 브라우저에서 직접 확인함. 실제 Supabase 프로젝트 자격증명이 없어 테이블 생성 적용 및 실 저장은 미검증 — Supabase 프로젝트에 마이그레이션 적용, `.env`에 `EXPO_PUBLIC_SUPABASE_URL`/`EXPO_PUBLIC_SUPABASE_ANON_KEY` 설정, Auth의 Anonymous Sign-Ins 활성화 필요. 디자인/법무 요청은 inbox 참고.
