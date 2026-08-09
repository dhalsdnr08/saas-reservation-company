// 백로그 14-3 "아이콘 세트 전면 적용" — outbox/design-icon-set-2026-08-07.md 4절 신규 View 도형 스펙 구현.
// react-native-svg/lucide-react-native 네이티브 링킹 블로커(docs/design-system.md 6절)가 아직 유효해
// 신규 네이티브 의존성 없이 View/Text 조합만으로 만든다. 향후 블로커가 풀리면 각 컴포넌트를
// 레지스트리의 lucide 아이콘명으로 1:1 스왑할 수 있다(설계 문서 4절 각 소절 상단 주석 참고).
//
// 스펙 원안은 22×22(customer)/24×22(team) 박스 기준 고정 px 값이라, size prop으로 다른 크기에도
// 쓸 수 있도록(탭바 20px, 빈 상태 히어로 28px) 22 기준 스케일 팩터를 곱해 비례 축소/확대한다.
import { View } from 'react-native';
import { colors } from '../theme/colors';

interface IconProps {
  color?: string;
  size?: number;
}

// 4-1. `customer` (사람 1인) — 탭바 `☺` 교체, 고객 빈 상태
export function CustomerIcon({ color = colors.ink400, size = 22 }: IconProps) {
  const s = size / 22;
  return (
    <View style={{ width: size, height: size }}>
      <View
        style={{
          position: 'absolute',
          top: 2 * s,
          left: 7 * s,
          width: 8 * s,
          height: 8 * s,
          borderRadius: 4 * s,
          backgroundColor: color,
        }}
      />
      <View
        style={{
          position: 'absolute',
          bottom: 0,
          left: 3 * s,
          width: 16 * s,
          height: 12 * s,
          overflow: 'hidden',
        }}
      >
        <View
          style={{
            width: 16 * s,
            height: 16 * s,
            borderRadius: 8 * s,
            backgroundColor: color,
          }}
        />
      </View>
    </View>
  );
}

// 4-2. `team` (사람 2인 이상 — 직원/팀)
export function TeamIcon({ color = colors.ink400, size = 22 }: IconProps) {
  const s = size / 22;
  const width = 24 * s;
  return (
    <View style={{ width, height: size }}>
      <View
        style={{
          position: 'absolute',
          top: 2 * s,
          left: 3 * s,
          width: 7 * s,
          height: 7 * s,
          borderRadius: 3.5 * s,
          backgroundColor: color,
        }}
      />
      <View
        style={{
          position: 'absolute',
          top: 2 * s,
          left: 11 * s,
          width: 7 * s,
          height: 7 * s,
          borderRadius: 3.5 * s,
          backgroundColor: color,
        }}
      />
      <View
        style={{
          position: 'absolute',
          bottom: 0,
          left: 2 * s,
          width: 20 * s,
          height: 10 * s,
          overflow: 'hidden',
        }}
      >
        <View
          style={{
            width: 20 * s,
            height: 20 * s,
            borderRadius: 10 * s,
            backgroundColor: color,
          }}
        />
      </View>
    </View>
  );
}

// 4-3. `service` (서비스/상품) — 둥근 사각 칩 윤곽 + 가격표 점
export function ServiceIcon({ color = colors.ink400, size = 22 }: IconProps) {
  const s = size / 22;
  return (
    <View style={{ width: size, height: size }}>
      <View
        style={{
          position: 'absolute',
          left: 2 * s,
          top: 4 * s,
          width: 18 * s,
          height: 14 * s,
          borderRadius: 4 * s,
          borderWidth: Math.max(1, 1.5 * s),
          borderColor: color,
        }}
      />
      <View
        style={{
          position: 'absolute',
          left: 18 * s,
          top: 1 * s,
          width: 4 * s,
          height: 4 * s,
          borderRadius: 2 * s,
          backgroundColor: color,
        }}
      />
    </View>
  );
}

// 4-4. `payment` (결제/카드) — 카드 윤곽 + 마그네틱 스트라이프
export function PaymentIcon({ color = colors.ink400, size = 22 }: IconProps) {
  const s = size / 22;
  return (
    <View style={{ width: size, height: size }}>
      <View
        style={{
          position: 'absolute',
          left: 2 * s,
          top: 4.5 * s,
          width: 18 * s,
          height: 13 * s,
          borderRadius: 3 * s,
          borderWidth: Math.max(1, 1.5 * s),
          borderColor: color,
        }}
      />
      <View
        style={{
          position: 'absolute',
          left: 2 * s,
          top: 8.5 * s,
          width: 18 * s,
          height: 1.5 * s,
          backgroundColor: color,
        }}
      />
    </View>
  );
}

// 4-5. `no-data` (막대 그래프) — 지표/차트 데이터 없음
export function NoDataIcon({ color = colors.ink400, size = 22 }: IconProps) {
  const s = size / 22;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 3 * s, width: size, height: 18 * s }}>
      <View style={{ width: 4 * s, height: 8 * s, borderRadius: 1 * s, backgroundColor: color }} />
      <View style={{ width: 4 * s, height: 14 * s, borderRadius: 1 * s, backgroundColor: color }} />
      <View style={{ width: 4 * s, height: 10 * s, borderRadius: 1 * s, backgroundColor: color }} />
    </View>
  );
}
