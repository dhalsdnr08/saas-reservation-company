// 빈 상태(Empty State) 대형 일러스트 3종 — `EmptyState`의 `size="lg"` 전용, View 전용 구현
// (신규 네이티브 의존성 없음). 공통 규칙: 본체는 `ink.900` 라인(1.5~2px, 채움 없음), 우하단/우상단에
// `accent` 색 포인트 배지 원 하나만 채워서 "accent는 넓은 면적 대신 포인트로만" 원칙을 지킨다
// (docs/design-system.md 5-1절과 동일 논리, outbox/design-emptystate-upgrade-2026-08-09.md 3절).
import { StyleSheet, View } from 'react-native';
import { colors } from '../theme/colors';

interface IllustrationProps {
  size?: number;
}

const BOX = 140;
const STROKE = 2;

// "오늘 예약이 없어요" — 홈/캘린더 공용. 캘린더 몸체 + 바인더 클립 2개 + 헤더 구분선 + 격자선(연하게)
// + 우하단 accent 원(시계 표시).
export function CalendarEmptyIllustration({ size = BOX }: IllustrationProps) {
  const s = size / BOX;
  return (
    <View style={{ width: size, height: size }}>
      <View
        style={[
          styles.bodyOutline,
          {
            top: 18 * s,
            left: 10 * s,
            width: 120 * s,
            height: 100 * s,
            borderRadius: 12 * s,
            borderWidth: STROKE * s,
          },
        ]}
      />
      <View style={[styles.clip, { top: 8 * s, left: 38 * s, width: 6 * s, height: 18 * s, borderRadius: 3 * s }]} />
      <View style={[styles.clip, { top: 8 * s, left: 96 * s, width: 6 * s, height: 18 * s, borderRadius: 3 * s }]} />
      <View style={[styles.hairline, { top: 46 * s, left: 10 * s, width: 120 * s }]} />
      {[64, 78, 92].map((top) => (
        <View key={top} style={[styles.gridline, { top: top * s, left: 20 * s, width: 100 * s }]} />
      ))}
      <View style={[styles.badge, { width: 28 * s, height: 28 * s, borderRadius: 14 * s, right: 4 * s, bottom: 4 * s }]}>
        <View
          style={[
            styles.clockRing,
            { top: 6 * s, left: 6 * s, width: 16 * s, height: 16 * s, borderRadius: 8 * s, borderWidth: 1.5 * s },
          ]}
        >
          <View style={[styles.clockHand, { top: 2.5 * s, left: 7.25 * s, width: 1.5 * s, height: 5 * s }]} />
          <View style={[styles.clockHand, { top: 6.5 * s, left: 8 * s, width: 4 * s, height: 1.5 * s }]} />
        </View>
      </View>
    </View>
  );
}

// "아직 등록된 고객이 없어요" — 겹친 원 2개(머리) + 큰 반원(몸통) + 우상단 accent 원("+" 표시).
export function CustomersEmptyIllustration({ size = BOX }: IllustrationProps) {
  const s = size / BOX;
  return (
    <View style={{ width: size, height: size }}>
      <View
        style={[
          styles.bodyOutline,
          { top: 30 * s, left: 34 * s, width: 44 * s, height: 44 * s, borderRadius: 22 * s, borderWidth: STROKE * s },
        ]}
      />
      <View
        style={[
          styles.bodyOutline,
          { top: 40 * s, left: 62 * s, width: 44 * s, height: 44 * s, borderRadius: 22 * s, borderWidth: STROKE * s },
        ]}
      />
      <View style={{ position: 'absolute', top: 70 * s, left: 20 * s, width: 100 * s, height: 50 * s, overflow: 'hidden' }}>
        <View
          style={[
            styles.bodyOutline,
            { position: 'relative', top: 0, left: 0, width: 100 * s, height: 100 * s, borderRadius: 50 * s, borderWidth: STROKE * s },
          ]}
        />
      </View>
      <View style={[styles.badge, { width: 28 * s, height: 28 * s, borderRadius: 14 * s, right: 6 * s, top: 6 * s }]}>
        <View style={[styles.plusBar, { top: 13 * s, left: 7 * s, width: 14 * s, height: 2 * s }]} />
        <View style={[styles.plusBar, { top: 7 * s, left: 13 * s, width: 2 * s, height: 14 * s }]} />
      </View>
    </View>
  );
}

// "새로운 알림이 없어요" — 종 모양(border-only) + 손잡이 + 우하단 accent 원(체크 표시).
export function NotificationsEmptyIllustration({ size = BOX }: IllustrationProps) {
  const s = size / BOX;
  return (
    <View style={{ width: size, height: size }}>
      <View
        style={[
          styles.bodyOutline,
          {
            top: 26 * s,
            left: 44 * s,
            width: 52 * s,
            height: 52 * s,
            borderTopLeftRadius: 26 * s,
            borderTopRightRadius: 26 * s,
            borderBottomLeftRadius: 6 * s,
            borderBottomRightRadius: 6 * s,
            borderWidth: STROKE * s,
            borderBottomWidth: 0,
          },
        ]}
      />
      <View style={[styles.hairline, { top: 78 * s, left: 36 * s, width: 68 * s }]} />
      <View
        style={[
          styles.handle,
          { top: 82 * s, left: 62 * s, width: 16 * s, height: 16 * s, borderRadius: 8 * s, borderWidth: STROKE * s },
        ]}
      />
      <View style={[styles.badge, { width: 28 * s, height: 28 * s, borderRadius: 14 * s, right: 20 * s, bottom: 10 * s }]}>
        <View style={[styles.checkShort, { top: 14 * s, left: 6 * s, width: 6 * s, height: 2 * s }]} />
        <View style={[styles.checkLong, { top: 10 * s, left: 9 * s, width: 11 * s, height: 2 * s }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bodyOutline: {
    position: 'absolute',
    borderColor: colors.ink900,
    backgroundColor: 'transparent',
  },
  clip: {
    position: 'absolute',
    backgroundColor: colors.ink900,
  },
  hairline: {
    position: 'absolute',
    height: 1.5,
    backgroundColor: colors.ink900,
  },
  gridline: {
    position: 'absolute',
    height: 1,
    backgroundColor: colors.ink400,
  },
  handle: {
    position: 'absolute',
    borderColor: colors.ink900,
    borderTopWidth: 0,
    backgroundColor: 'transparent',
  },
  badge: {
    position: 'absolute',
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clockRing: {
    position: 'absolute',
    borderColor: colors.surface,
  },
  clockHand: {
    position: 'absolute',
    backgroundColor: colors.surface,
    borderRadius: 1,
  },
  plusBar: {
    position: 'absolute',
    backgroundColor: colors.surface,
    borderRadius: 1,
  },
  checkShort: {
    position: 'absolute',
    backgroundColor: colors.surface,
    borderRadius: 1,
    transform: [{ rotate: '45deg' }],
  },
  checkLong: {
    position: 'absolute',
    backgroundColor: colors.surface,
    borderRadius: 1,
    transform: [{ rotate: '-45deg' }],
  },
});
