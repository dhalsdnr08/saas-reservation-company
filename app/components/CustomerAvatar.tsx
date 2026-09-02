import { StyleSheet, Text, View } from 'react-native';
import { getCustomerColor, getStaffInitial } from '../lib/staffColor';

interface CustomerAvatarProps {
  name: string;
  size?: number;
  testID?: string;
}

// 2026-08-26 — "사장님 화면 (타임라인).dc.html" 시안 반영으로 고객 아바타 색 원칙이 뒤집혔다.
// 기존엔 고객 아바타가 항상 ink.400 고정 단색이었다("직원 팔레트와 섞이면 의미가 흐려진다",
// outbox/design-home-density-2026-08-08.md 2절 / outbox/design-ia-navigation-2026-07-31.md 3절).
// 새 시안은 고객마다 다른 파스텔 톤을 쓰므로(theme/colors.ts customer[], 이름 해시로 인덱싱 —
// app/lib/staffColor.ts의 getCustomerColor) 그 원칙을 폐기하고 이 팔레트로 교체한다. 직원 팔레트
// (StaffAvatar, colors.staff)와는 값 자체가 겹치지 않아 여전히 시각적으로 혼동되지 않는다.
export default function CustomerAvatar({ name, size = 32, testID }: CustomerAvatarProps) {
  const { bg, text } = getCustomerColor(name);
  return (
    <View
      style={[styles.circle, { width: size, height: size, borderRadius: size / 2, backgroundColor: bg }]}
      testID={testID}
    >
      <Text style={[styles.initial, { fontSize: Math.max(size * 0.4, 10), color: text }]}>{getStaffInitial(name)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  initial: {
    fontWeight: '700',
  },
});
