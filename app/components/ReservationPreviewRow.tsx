import { StyleSheet, Text, View } from 'react-native';
import CustomerAvatar from './CustomerAvatar';
import { STATUS_LABEL } from './ReservationRow';
import StatusBadge from './StatusBadge';
import { formatTimeRange } from '../lib/date';
import { Reservation } from '../types/reservation';
import { colors, shadow } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';
import { typography } from '../theme/typography';

interface ReservationPreviewRowProps {
  reservation: Reservation;
  testID?: string;
}

// 월별 캘린더 날짜 탭 팝업(백로그 15번) 전용 경량 프리뷰 행 — 액션 버튼 없이 읽기 전용으로
// 요약만 보여준다. `ReservationRow`를 그대로 쓰면 확정/취소 버튼까지 딸려와 팝업이 무거워지므로
// 스타일 토큰(카드/타이포)만 재사용한 축소판(outbox/design-calendar-monthly-view-2026-08-09.md 5절).
// 고객 아바타는 스크린샷의 다색 배열 대신 기존 `CustomerAvatar`(중립 고정색)를 그대로 쓴다(6절 —
// 14-5에서 이미 합의된 "고객 아바타는 직원 팔레트와 혼동되지 않게 항상 중립색" 원칙과 충돌 방지).
export default function ReservationPreviewRow({ reservation, testID }: ReservationPreviewRowProps) {
  return (
    <View style={styles.row} testID={testID}>
      <CustomerAvatar name={reservation.customer_name} size={32} />
      <View style={styles.textCol}>
        <Text style={styles.customerService} numberOfLines={1}>
          {reservation.customer_name} · {reservation.service_name}
        </Text>
        <Text style={styles.time}>{formatTimeRange(reservation.start_at, reservation.end_at)}</Text>
      </View>
      <StatusBadge status={reservation.status} label={STATUS_LABEL[reservation.status]} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    minHeight: 60,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    ...shadow.card,
  },
  textCol: {
    flex: 1,
    gap: 2,
  },
  customerService: {
    fontSize: typography.label.fontSize,
    fontWeight: '600',
    color: colors.ink900,
  },
  time: {
    fontSize: typography.caption.fontSize,
    color: colors.ink600,
  },
});
