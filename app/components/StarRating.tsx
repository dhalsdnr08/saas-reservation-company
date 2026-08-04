import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme/colors';
import { minTouchTarget } from '../theme/spacing';

const STAR_COUNT = 5;

interface StarRatingProps {
  rating: number;
  size?: number;
  onChange?: (value: number) => void;
  testIDPrefix?: string;
}

// 읽기 전용(평균 평점 표시)/입력(고객용 별점 선택) 모드를 onChange 유무로 분기하는 공용 별점 컴포넌트.
// 아이콘 라이브러리를 새로 추가하지 않고(BottomTabBar와 동일한 판단, 네이티브 링킹 검증 불가 제약)
// 유니코드 별 글리프(★/☆)를 텍스트로 렌더링한다.
export default function StarRating({ rating, size = 16, onChange, testIDPrefix }: StarRatingProps) {
  const filledCount = Math.round(rating);
  const isInput = Boolean(onChange);

  return (
    <View style={styles.row} testID={testIDPrefix ? `${testIDPrefix}-star-rating` : undefined}>
      {Array.from({ length: STAR_COUNT }, (_, i) => i + 1).map((starValue) => {
        const filled = starValue <= filledCount;
        const star = (
          <Text style={{ fontSize: size, color: filled ? colors.rating : colors.ink400 }}>
            {filled ? '★' : '☆'}
          </Text>
        );

        if (!isInput) {
          return <View key={starValue}>{star}</View>;
        }

        return (
          <Pressable
            key={starValue}
            onPress={() => onChange?.(starValue)}
            style={styles.inputStarTouchArea}
            hitSlop={4}
            testID={testIDPrefix ? `${testIDPrefix}-star-${starValue}` : undefined}
          >
            {star}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  // 시각 크기(별 글리프)는 그대로 두고 터치 영역만 44x44까지 넓힌다(design-system.md 3절 터치 타겟 원칙).
  inputStarTouchArea: {
    width: minTouchTarget,
    height: minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
