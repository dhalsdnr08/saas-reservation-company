import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import ReservationPreviewRow from './ReservationPreviewRow';
import { formatDateKeyLabel, formatTime } from '../lib/date';
import { Reservation } from '../types/reservation';
import { colors } from '../theme/colors';
import { spacing, radius, touchHitSlop } from '../theme/spacing';
import { typography } from '../theme/typography';

type LoadStatus = 'idle' | 'loading' | 'error';

interface MonthDayPopupProps {
  visible: boolean;
  dateKey: string | null;
  status: LoadStatus;
  errorMessage: string | null;
  reservations: Reservation[];
  onClose: () => void;
  onViewDay: () => void;
}

// 월별 캘린더 날짜 탭 → 요약 팝업(백로그 15번, 5절). 이 프로젝트 최초의 오버레이 컴포넌트 —
// docs/design-system.md 4-6절 "인라인 확장" 원칙에 대한 명시적 예외(그리드 셀 하나가 여러 항목의
// 요약이라 인라인으로 펼치면 월 그리드 레이아웃이 깨지기 때문, 설계 문서 5-1절).
// 그리드는 dimmed 상태로 뒤에 계속 보이는 하단 슬라이드 카드로 구현해 완전히 다른 화면처럼 느껴지지
// 않게 한다. 확정/취소 같은 실제 액션은 여기서 하지 않고 "일별 상세보기"로 넘어가야만 가능하다(5절).
export default function MonthDayPopup({
  visible,
  dateKey,
  status,
  errorMessage,
  reservations,
  onClose,
  onViewDay,
}: MonthDayPopupProps) {
  const summaryLine =
    reservations.length > 0
      ? `예약 ${reservations.length}건 · ${formatTime(reservations[0].start_at)} 첫 예약 · ${formatTime(
          reservations[reservations.length - 1].start_at,
        )} 마지막 예약`
      : null;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} testID="month-day-popup">
      <Pressable style={styles.backdrop} onPress={onClose} testID="month-day-popup-backdrop" />
      <View style={styles.cardWrap} pointerEvents="box-none">
        <View style={styles.card}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>{dateKey ? formatDateKeyLabel(dateKey) : ''}</Text>
            <Pressable onPress={onClose} hitSlop={touchHitSlop} testID="month-day-popup-close">
              <Text style={styles.closeText}>×</Text>
            </Pressable>
          </View>

          {status === 'loading' ? (
            <ActivityIndicator style={styles.loading} testID="month-day-popup-loading" />
          ) : status === 'error' ? (
            <Text style={styles.errorText} testID="month-day-popup-error">
              {errorMessage}
            </Text>
          ) : reservations.length === 0 ? (
            <Text style={styles.emptyText} testID="month-day-popup-empty">
              이 날짜엔 예약이 없어요
            </Text>
          ) : (
            <>
              {summaryLine ? <Text style={styles.summaryLine}>{summaryLine}</Text> : null}
              <ScrollView style={styles.list} contentContainerStyle={styles.listContent} testID="month-day-popup-list">
                {reservations.map((reservation) => (
                  <ReservationPreviewRow
                    key={reservation.id}
                    reservation={reservation}
                    testID={`month-popup-reservation-${reservation.id}`}
                  />
                ))}
              </ScrollView>
            </>
          )}

          <Pressable style={styles.viewDayButton} onPress={onViewDay} testID="month-day-popup-view-day">
            <Text style={styles.viewDayButtonText}>일별 상세보기 ›</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(27, 31, 59, 0.4)', // ink900 기반 반투명 — 순검정 대신 브랜드 톤 유지
  },
  cardWrap: {
    // flex:1만으로는 react-native-web에서 Modal 루트의 실제 높이가 애매하게 계산돼(문서 흐름
    // 높이를 상속받는 경우가 있음) 카드가 화면 밖으로 밀려나는 문제가 있었다 — backdrop과 동일하게
    // 절대 위치로 뷰포트 전체를 확실히 채운다.
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'flex-end',
  },
  card: {
    maxHeight: '75%',
    backgroundColor: colors.bg,
    borderTopLeftRadius: radius.lg + 4,
    borderTopRightRadius: radius.lg + 4,
    paddingTop: spacing.lg,
    paddingHorizontal: spacing.xxl - 4,
    paddingBottom: spacing.xxl,
    gap: spacing.sm,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    fontSize: typography.title.fontSize,
    fontWeight: typography.title.fontWeight,
    color: colors.ink900,
  },
  closeText: {
    fontSize: typography.display.fontSize,
    color: colors.ink400,
    lineHeight: typography.display.fontSize,
  },
  summaryLine: {
    fontSize: typography.caption.fontSize + 1,
    color: colors.ink600,
  },
  loading: {
    marginVertical: spacing.xxl,
  },
  errorText: {
    color: colors.danger,
    fontSize: typography.caption.fontSize + 1,
    marginVertical: spacing.lg,
  },
  emptyText: {
    fontSize: typography.body.fontSize,
    color: colors.ink600,
    marginVertical: spacing.xxl,
    textAlign: 'center',
  },
  list: {
    maxHeight: 320,
  },
  listContent: {
    gap: spacing.md,
    paddingVertical: spacing.xs,
  },
  viewDayButton: {
    marginTop: spacing.md,
    backgroundColor: colors.ink900,
    borderRadius: radius.lg,
    paddingVertical: spacing.md + 2,
    alignItems: 'center',
    minHeight: 44,
    justifyContent: 'center',
  },
  viewDayButtonText: {
    color: colors.surface,
    fontSize: typography.label.fontSize + 1,
    fontWeight: typography.label.fontWeight,
  },
});
