import { StyleSheet, Text, View } from 'react-native';
import { getStaffInitial } from '../lib/staffColor';
import { colors } from '../theme/colors';

interface CustomerAvatarProps {
  name: string;
  size?: number;
  testID?: string;
}

// 고객 구분용 아바타 원(중립 ink.400 배경 고정 + 흰 이니셜). 직원 색 팔레트(StaffAvatar)는
// "소수의 팀원을 구분"하는 용도라 여기 쓰지 않는다 — 두 아바타 체계가 섞이면 의미가 흐려진다는
// 판단(outbox/design-home-density-2026-08-08.md 2절, outbox/design-ia-navigation-2026-07-31.md 3절).
// 이니셜 추출 로직은 StaffAvatar와 동일하게 app/lib/staffColor.ts의 getStaffInitial을 재사용한다.
export default function CustomerAvatar({ name, size = 32, testID }: CustomerAvatarProps) {
  return (
    <View
      style={[styles.circle, { width: size, height: size, borderRadius: size / 2 }]}
      testID={testID}
    >
      <Text style={[styles.initial, { fontSize: Math.max(size * 0.4, 10) }]}>{getStaffInitial(name)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.ink400,
  },
  initial: {
    color: colors.surface,
    fontWeight: '700',
  },
});
