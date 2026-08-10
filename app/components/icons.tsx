// 백로그 14-3 "아이콘 세트 전면 적용"이 도입한 View 도형 아이콘 12종을 실제 SVG(lucide-react-native)로
// 전환했다(2026-08-10, react-native-svg 네이티브 링킹 블로커 해소 — 오민욱님이 `expo run:android`로
// Dev Client 네이티브 빌드에 성공해 네이티브 모듈 추가가 가능해짐). 각 함수 아래 주석의 lucide명은
// `docs/design-system.md` 6절 레지스트리에 처음부터 기록해둔 매핑을 그대로 따른 것 — 그 문서가
// "향후 lucide-react-native 도입 시 레지스트리의 lucide명으로 1:1 스왑 가능"이라고 여러 차례 명시해둔
// 대로 아이콘 형태만 교체하고 색/사이즈 계약(IconProps: color/size)은 그대로 유지한다(이번 범위에
// 색 톤 변경은 포함하지 않음 — 다음 단계에서 별도 진행 예정).
//
// 레지스트리에 lucide 매핑이 없는 항목(빈 상태 대형 일러스트 `emptyIllustrations.tsx`의 커스텀 라인아트
// 3종, 탭바/체크박스/화살표 등 원래부터 텍스트 글리프였던 모드 A 항목들)은 이번 전환 범위에서 제외했다 —
// 상세 판단 근거는 `docs/design-system.md` 6절 갱신 노트 참고.
// 배럴(`lucide-react-native`)에서 그냥 import하면 Metro가 트리쉐이킹을 못 해 미사용 아이콘
// 1500여 개가 전부 웹 번들에 들려온다(직접 확인: 배럴 import 시 991KB→2.9MB, 369→2170 모듈).
// 패키지가 공식으로 지원하는 아이콘별 서브패스(`lucide-react-native/icons/<kebab-name>`, package.json
// exports map)로 개별 import해 번들 크기를 원래 수준으로 유지한다. import 지역명은 문서(레지스트리)
// 표기와 맞추되, 실제 파일명이 리네임된 두 경우만 실제 파일 경로를 쓴다(`home`→`house`,
// `bar-chart-3`→`chart-column`, 위 각 함수 주석 참고).
//
// ⚠️ 서브패스 import를 쓰면 `npx tsc --noEmit`이 기본 Node 콜스택 크기에서 `RangeError: Maximum
// call stack size exceeded`로 죽는다(TypeScript 6.0.3 + 각 아이콘 .d.ts가 공유 배럴 타입을 반복
// 참조하는 조합 문제로 보임, 타입 오류 아님 — `node --stack-size=8000`으로 늘리면 통과). 이 저장소
// 검증 관례(`npx tsc --noEmit`)를 그대로 쓰면 이 파일이 원인인 것처럼 오해할 수 있으므로, 이제부터는
// `npm run typecheck`(package.json에 스택 크기 늘린 스크립트로 추가함)를 쓴다.
import Ban from 'lucide-react-native/icons/ban';
import Bell from 'lucide-react-native/icons/bell';
import BarChart3 from 'lucide-react-native/icons/chart-column';
import CreditCard from 'lucide-react-native/icons/credit-card';
import Crown from 'lucide-react-native/icons/crown';
import Home from 'lucide-react-native/icons/house';
import Info from 'lucide-react-native/icons/info';
import LayoutGrid from 'lucide-react-native/icons/layout-grid';
import MessageCircle from 'lucide-react-native/icons/message-circle';
import Tag from 'lucide-react-native/icons/tag';
import User from 'lucide-react-native/icons/user';
import Users from 'lucide-react-native/icons/users';
import { colors } from '../theme/colors';

interface IconProps {
  color?: string;
  size?: number;
}

// 레지스트리 id `customer` → lucide `user`. 탭바("고객" 탭, 기존 ☺ 교체)와 고객 빈 상태에서 재사용.
export function CustomerIcon({ color = colors.ink400, size = 22 }: IconProps) {
  return <User color={color} size={size} />;
}

// 레지스트리 id `team` → lucide `users`. `filled` prop(설정 메뉴 "직원 관리" 타일에서 false로 호출,
// outbox/design-settings-icons-2026-08-09.md 4절 "border-only 변형")은 View 도형 시절엔 배경 채움 유무로
// 구현했던 것을 SVG의 `fill`로 옮겨 그대로 재현한다 — stroke(선)는 항상 그려지고, filled=true일 때만
// 안쪽도 같은 색으로 채운다.
export function TeamIcon({ color = colors.ink400, size = 22, filled = true }: IconProps & { filled?: boolean }) {
  return <Users color={color} size={size} fill={filled ? color : 'none'} />;
}

// 레지스트리 id `service` → lucide `tag`.
export function ServiceIcon({ color = colors.ink400, size = 22 }: IconProps) {
  return <Tag color={color} size={size} />;
}

// 레지스트리 id `payment` → lucide `credit-card`.
export function PaymentIcon({ color = colors.ink400, size = 22 }: IconProps) {
  return <CreditCard color={color} size={size} />;
}

// 레지스트리 id `no-data` → lucide `bar-chart-3`(현재 lucide 패키지에서는 `chart-column`의
// 하위 호환 별칭으로 재수출되지만, 문서 표기와 일치시키기 위해 `BarChart3` import명을 그대로 쓴다).
export function NoDataIcon({ color = colors.ink400, size = 22 }: IconProps) {
  return <BarChart3 color={color} size={size} />;
}

// 설정 메뉴 행 아이콘(모드 C) — 레지스트리 id `shop-info` → lucide `home`(위 `BarChart3`와 동일한 이유로
// `Home` import명 유지, 실제로는 `house` 아이콘의 별칭).
export function ShopInfoIcon({ color = colors.ink400, size = 22 }: IconProps) {
  return <Home color={color} size={size} />;
}

// 레지스트리 id `sms` → lucide `message-circle`.
export function SmsIcon({ color = colors.ink400, size = 22 }: IconProps) {
  return <MessageCircle color={color} size={size} />;
}

// 레지스트리 id `subscription` → lucide `crown`.
export function SubscriptionIcon({ color = colors.ink400, size = 22 }: IconProps) {
  return <Crown color={color} size={size} />;
}

// 레지스트리 id `dashboard` → lucide `layout-grid`.
export function SettingsDashboardIcon({ color = colors.ink400, size = 22 }: IconProps) {
  return <LayoutGrid color={color} size={size} />;
}

// 레지스트리 id `version` → lucide `info`.
export function VersionIcon({ color = colors.ink400, size = 22 }: IconProps) {
  return <Info color={color} size={size} />;
}

// 알림함 이벤트 아이콘(2026-08-10 신규) — 레지스트리 id `reminder` → lucide `bell`.
export function ReminderBellIcon({ color = colors.ink400, size = 22 }: IconProps) {
  return <Bell color={color} size={size} />;
}

// 레지스트리 id `cancelled-event` → lucide `ban`.
export function CancelledEventIcon({ color = colors.ink400, size = 22 }: IconProps) {
  return <Ban color={color} size={size} />;
}
