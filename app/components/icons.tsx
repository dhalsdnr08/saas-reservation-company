// 백로그 14-3 "아이콘 세트 전면 적용" — outbox/design-icon-set-2026-08-07.md 4절 신규 View 도형 스펙 구현.
// react-native-svg/lucide-react-native 네이티브 링킹 블로커(docs/design-system.md 6절)가 아직 유효해
// 신규 네이티브 의존성 없이 View/Text 조합만으로 만든다. 향후 블로커가 풀리면 각 컴포넌트를
// 레지스트리의 lucide 아이콘명으로 1:1 스왑할 수 있다(설계 문서 4절 각 소절 상단 주석 참고).
//
// 스펙 원안은 22×22(customer)/24×22(team) 박스 기준 고정 px 값이라, size prop으로 다른 크기에도
// 쓸 수 있도록(탭바 20px, 빈 상태 히어로 28px) 22 기준 스케일 팩터를 곱해 비례 축소/확대한다.
import { Text, View } from 'react-native';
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

// 4-2. `team` (사람 2인 이상 — 직원/팀). `filled=false`(border-only 버전, 신규)는 설정 메뉴
// "직원 관리" 타일(모드 C)에서 쓴다 — outbox/design-settings-icons-2026-08-09.md 4절.
export function TeamIcon({ color = colors.ink400, size = 22, filled = true }: IconProps & { filled?: boolean }) {
  const s = size / 22;
  const width = 24 * s;
  const stroke = Math.max(1, 1.5 * s);
  const shapeStyle = filled
    ? { backgroundColor: color }
    : { borderWidth: stroke, borderColor: color, backgroundColor: 'transparent' };
  return (
    <View style={{ width, height: size }}>
      <View
        style={[
          {
            position: 'absolute',
            top: 2 * s,
            left: 3 * s,
            width: 7 * s,
            height: 7 * s,
            borderRadius: 3.5 * s,
          },
          shapeStyle,
        ]}
      />
      <View
        style={[
          {
            position: 'absolute',
            top: 2 * s,
            left: 11 * s,
            width: 7 * s,
            height: 7 * s,
            borderRadius: 3.5 * s,
          },
          shapeStyle,
        ]}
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
          style={[
            {
              width: 20 * s,
              height: 20 * s,
              borderRadius: 10 * s,
            },
            shapeStyle,
          ]}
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

// 설정 메뉴 행 아이콘(모드 C) 신규 5종 — outbox/design-settings-icons-2026-08-09.md 4절.
// 몸체는 border-only(테두리만)를 기본으로 하되, 순수 테두리만으로 삼각형을 그리기 어려운 부분
// (지붕/말풍선 꼬리/왕관 뾰족함)은 기존 ServiceIcon의 가격점·PaymentIcon의 스트라이프와 동일하게
// "작은 채워진 포인트 요소" 절충으로 처리한다(이 코드베이스의 기존 border-only 아이콘들도 이미
// 그런 절충을 쓰고 있어 일관됨).

// `shop-info` — 샵 정보. 지붕 삼각형(채움) + 벽체 사각형(테두리만).
export function ShopInfoIcon({ color = colors.ink400, size = 22 }: IconProps) {
  const s = size / 22;
  return (
    <View style={{ width: size, height: size }}>
      <View
        style={{
          position: 'absolute',
          top: 2 * s,
          left: 3 * s,
          width: 0,
          height: 0,
          borderLeftWidth: 8 * s,
          borderRightWidth: 8 * s,
          borderBottomWidth: 7 * s,
          borderLeftColor: 'transparent',
          borderRightColor: 'transparent',
          borderBottomColor: color,
        }}
      />
      <View
        style={{
          position: 'absolute',
          top: 9 * s,
          left: 5 * s,
          width: 12 * s,
          height: 11 * s,
          borderRadius: 1 * s,
          borderWidth: Math.max(1, 1.5 * s),
          borderColor: color,
        }}
      />
    </View>
  );
}

// `sms` — 문자 자동발송 설정. 말풍선 몸체(테두리만) + 꼬리 삼각형(채움).
export function SmsIcon({ color = colors.ink400, size = 22 }: IconProps) {
  const s = size / 22;
  return (
    <View style={{ width: size, height: size }}>
      <View
        style={{
          position: 'absolute',
          top: 2 * s,
          left: 2 * s,
          width: 18 * s,
          height: 13 * s,
          borderRadius: 5 * s,
          borderWidth: Math.max(1, 1.5 * s),
          borderColor: color,
        }}
      />
      <View
        style={{
          position: 'absolute',
          top: 13.5 * s,
          left: 6 * s,
          width: 0,
          height: 0,
          borderLeftWidth: 3 * s,
          borderRightWidth: 3 * s,
          borderTopWidth: 4 * s,
          borderLeftColor: 'transparent',
          borderRightColor: 'transparent',
          borderTopColor: color,
        }}
      />
    </View>
  );
}

// `subscription` — 구독 관리. 왕관(삼각형 3개, 가운데가 가장 높음) + 하단 받침 바.
export function SubscriptionIcon({ color = colors.ink400, size = 22 }: IconProps) {
  const s = size / 22;
  const peak = (left: number, top: number, height: number) => ({
    position: 'absolute' as const,
    top: top * s,
    left: left * s,
    width: 0,
    height: 0,
    borderLeftWidth: 3 * s,
    borderRightWidth: 3 * s,
    borderBottomWidth: height * s,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    borderBottomColor: color,
  });
  return (
    <View style={{ width: size, height: size }}>
      <View style={peak(3, 6, 8)} />
      <View style={peak(9, 3, 11)} />
      <View style={peak(15, 6, 8)} />
      <View
        style={{
          position: 'absolute',
          bottom: 3 * s,
          left: 3 * s,
          width: 16 * s,
          height: 2.5 * s,
          borderRadius: 1 * s,
          backgroundColor: color,
        }}
      />
    </View>
  );
}

// `dashboard` — 관리자 대시보드(설정 메뉴 전용, 기존 NoDataIcon의 막대 3개 대신 2×2 그리드).
export function SettingsDashboardIcon({ color = colors.ink400, size = 22 }: IconProps) {
  const s = size / 22;
  const stroke = Math.max(1, 1.5 * s);
  const cellStyle = {
    position: 'absolute' as const,
    width: 8 * s,
    height: 8 * s,
    borderRadius: 2 * s,
    borderWidth: stroke,
    borderColor: color,
  };
  return (
    <View style={{ width: size, height: size }}>
      <View style={[cellStyle, { top: 2 * s, left: 2 * s }]} />
      <View style={[cellStyle, { top: 2 * s, left: 12 * s }]} />
      <View style={[cellStyle, { top: 12 * s, left: 2 * s }]} />
      <View style={[cellStyle, { top: 12 * s, left: 12 * s }]} />
    </View>
  );
}

// 알림함(NotificationInboxScreen) 이벤트 아이콘 2종 — outbox/design-notif-calendar-home-polish-2026-08-10.md
// 1-4절 스펙. 몸체는 위 설정 메뉴 아이콘들과 동일하게 "테두리만 + 작은 채워진 포인트 요소" 절충을 쓴다.

// `reminder` — 리마인드(3일전/1일전/당일) 알림. 종 몸체(테두리만) + 손잡이/타종바/추(채움).
export function ReminderBellIcon({ color = colors.ink400, size = 22 }: IconProps) {
  const s = size / 22;
  return (
    <View style={{ width: size, height: size }}>
      <View
        style={{
          position: 'absolute',
          top: 2 * s,
          left: 4 * s,
          width: 14 * s,
          height: 12 * s,
          borderTopLeftRadius: 7 * s,
          borderTopRightRadius: 7 * s,
          borderBottomLeftRadius: 2 * s,
          borderBottomRightRadius: 2 * s,
          borderWidth: Math.max(1, 1.5 * s),
          borderColor: color,
        }}
      />
      <View
        style={{
          position: 'absolute',
          top: 0,
          left: 9.5 * s,
          width: 3 * s,
          height: 3 * s,
          borderRadius: 1.5 * s,
          backgroundColor: color,
        }}
      />
      <View
        style={{
          position: 'absolute',
          top: 14 * s,
          left: 3 * s,
          width: 16 * s,
          height: 1.5 * s,
          borderRadius: 1 * s,
          backgroundColor: color,
        }}
      />
      <View
        style={{
          position: 'absolute',
          top: 16 * s,
          left: 9.5 * s,
          width: 3 * s,
          height: 3 * s,
          borderRadius: 1.5 * s,
          backgroundColor: color,
        }}
      />
    </View>
  );
}

// `cancelled-event` — 알림함 예약 취소 이벤트. 원(테두리만) + 대각선 하나(45도 회전한 채움 바).
// "위험"이 아니라 "무효/중단"을 담백하게 표현(danger 톤 대신 중립 톤과 함께 씀, 위 설계 문서 1-1절).
export function CancelledEventIcon({ color = colors.ink400, size = 22 }: IconProps) {
  const s = size / 22;
  return (
    <View style={{ width: size, height: size }}>
      <View
        style={{
          position: 'absolute',
          top: 2 * s,
          left: 2 * s,
          width: 18 * s,
          height: 18 * s,
          borderRadius: 9 * s,
          borderWidth: Math.max(1, 1.5 * s),
          borderColor: color,
        }}
      />
      <View
        style={{
          position: 'absolute',
          top: 10.25 * s,
          left: 3 * s,
          width: 16 * s,
          height: Math.max(1, 1.5 * s),
          backgroundColor: color,
          transform: [{ rotate: '45deg' }],
        }}
      />
    </View>
  );
}

// `version` — 버전 정보. 원 안에 "i" 문자 글리프(기존 `check` 글리프와 동일한 문자 글리프 패턴).
export function VersionIcon({ color = colors.ink400, size = 22 }: IconProps) {
  const stroke = Math.max(1, size * 0.07);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderWidth: stroke,
        borderColor: color,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ color, fontSize: size * 0.6, fontWeight: '700', fontStyle: 'italic' }}>i</Text>
    </View>
  );
}
