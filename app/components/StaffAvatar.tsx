import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';
import { getStaffColor, getStaffInitial } from '../lib/staffColor';

interface StaffAvatarProps {
  name: string;
  index: number;
  size?: number;
  testID?: string;
}

// 직원 구분용 아바타 원(색 + 흰 이니셜). 새 예약 폼 담당 직원 칩(14px), 예약 카드 담당자 줄(12px),
// 직원별 컬럼 캘린더 헤더(24px)에서 크기만 다르게 재사용한다.
export default function StaffAvatar({ name, index, size = 24, testID }: StaffAvatarProps) {
  return (
    <View
      style={[
        styles.circle,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: getStaffColor(index) },
      ]}
      testID={testID}
    >
      <Text style={[styles.initial, { fontSize: Math.max(size * 0.5, 8) }]}>{getStaffInitial(name)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  initial: {
    color: colors.surface,
    fontWeight: '700',
  },
});
