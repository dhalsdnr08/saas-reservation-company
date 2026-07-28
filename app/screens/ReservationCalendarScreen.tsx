import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useAppNavStore } from '../store/useAppNavStore';
import { useReservationStore } from '../store/useReservationStore';
import { Reservation, ReservationStatus } from '../types/reservation';
import { theme } from '../lib/theme';

const STATUS_LABEL: Record<ReservationStatus, string> = {
  pending: '대기',
  confirmed: '확정',
  cancelled: '취소',
};

const WEEKDAY_LABELS = ['일', '월', '화', '수', '목', '금', '토'];

function toDateKey(date: Date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function startOfWeek(date: Date) {
  const d = new Date(date);
  d.setDate(d.getDate() - d.getDay());
  d.setHours(0, 0, 0, 0);
  return d;
}

function buildWeekDays(weekStart: Date) {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + i);
    return d;
  });
}

interface Props {
  shopId: string;
}

export default function ReservationCalendarScreen({ shopId }: Props) {
  const {
    reservations,
    status,
    errorMessage,
    actionStatus,
    actionError,
    fetchForShop,
    addReservation,
    updateStatus,
  } = useReservationStore();
  const goToOnboarding = useAppNavStore((s) => s.goToOnboarding);

  const today = useMemo(() => new Date(), []);
  const [weekStart, setWeekStart] = useState(() => startOfWeek(today));
  const [selectedDate, setSelectedDate] = useState(() => toDateKey(today));
  const [showForm, setShowForm] = useState(false);
  const [formName, setFormName] = useState('');
  const [formPhone, setFormPhone] = useState('');
  const [formTime, setFormTime] = useState('10:00');
  const [formDuration, setFormDuration] = useState('60');
  const [formMemo, setFormMemo] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    fetchForShop(shopId);
  }, [shopId]);

  const weekDays = useMemo(() => buildWeekDays(weekStart), [weekStart]);

  const reservationsForSelectedDate = useMemo(
    () =>
      reservations
        .filter((r) => r.start_at.slice(0, 10) === selectedDate)
        .sort((a, b) => a.start_at.localeCompare(b.start_at)),
    [reservations, selectedDate]
  );

  const handleAddReservation = async () => {
    setFormError(null);

    if (!formName.trim()) {
      setFormError('고객 이름을 입력해주세요.');
      return;
    }
    if (!/^\d{1,2}:\d{2}$/.test(formTime)) {
      setFormError('시간은 HH:mm 형식으로 입력해주세요. 예) 14:30');
      return;
    }
    const duration = Number(formDuration);
    if (!Number.isFinite(duration) || duration <= 0) {
      setFormError('소요 시간(분)을 올바르게 입력해주세요.');
      return;
    }

    const ok = await addReservation(shopId, {
      customer_name: formName.trim(),
      customer_phone: formPhone.trim(),
      date: selectedDate,
      time: formTime,
      durationMinutes: duration,
      memo: formMemo.trim(),
    });

    if (ok) {
      setFormName('');
      setFormPhone('');
      setFormMemo('');
      setFormTime('10:00');
      setFormDuration('60');
      setShowForm(false);
    } else {
      setFormError(useReservationStore.getState().actionError ?? '예약 추가 중 오류가 발생했습니다.');
    }
  };

  return (
    <View style={styles.flex} testID="reservation-calendar-screen">
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>예약 캘린더</Text>
          <Text style={styles.subtitle}>shop_id: {shopId}</Text>
        </View>
        <Pressable onPress={goToOnboarding} testID="nav-add-shop">
          <Text style={styles.headerLink}>+ 샵 등록</Text>
        </Pressable>
      </View>

      <View style={styles.weekNav}>
        <Pressable
          onPress={() =>
            setWeekStart((prev) => {
              const d = new Date(prev);
              d.setDate(d.getDate() - 7);
              return d;
            })
          }
          testID="prev-week"
          hitSlop={8}
        >
          <Text style={styles.weekNavArrow}>‹</Text>
        </Pressable>
        <Text style={styles.weekLabel}>
          {weekDays[0].getMonth() + 1}월 {weekDays[0].getDate()}일 - {weekDays[6].getMonth() + 1}월{' '}
          {weekDays[6].getDate()}일
        </Text>
        <Pressable
          onPress={() =>
            setWeekStart((prev) => {
              const d = new Date(prev);
              d.setDate(d.getDate() + 7);
              return d;
            })
          }
          testID="next-week"
          hitSlop={8}
        >
          <Text style={styles.weekNavArrow}>›</Text>
        </Pressable>
      </View>

      <View style={styles.dayStrip}>
        {weekDays.map((day) => {
          const key = toDateKey(day);
          const selected = key === selectedDate;
          const isToday = key === toDateKey(today);
          return (
            <Pressable
              key={key}
              onPress={() => setSelectedDate(key)}
              style={[styles.dayCell, selected && styles.dayCellSelected]}
              testID={`day-${key}`}
            >
              <Text style={[styles.dayWeekday, selected && styles.dayTextSelected]}>
                {WEEKDAY_LABELS[day.getDay()]}
              </Text>
              <Text
                style={[
                  styles.dayNumber,
                  selected && styles.dayTextSelected,
                  isToday && !selected && styles.dayNumberToday,
                ]}
              >
                {day.getDate()}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {status === 'loading' ? (
        <View style={styles.centered}>
          <ActivityIndicator color={theme.colors.ink900} />
        </View>
      ) : errorMessage ? (
        <View style={styles.centered}>
          <Text style={styles.errorText} testID="reservation-error">
            {errorMessage}
          </Text>
        </View>
      ) : (
        <FlatList
          data={reservationsForSelectedDate}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.list}
          testID="reservation-list"
          ListEmptyComponent={<Text style={styles.emptyText}>선택한 날짜에 예약이 없어요.</Text>}
          renderItem={({ item }) => <ReservationCard item={item} onChangeStatus={updateStatus} />}
        />
      )}

      {showForm ? (
        <ScrollView
          style={styles.formSheet}
          contentContainerStyle={styles.formSheetContent}
          testID="reservation-form"
        >
          <Text style={styles.formTitle}>{selectedDate} 예약 추가</Text>

          <Text style={styles.label}>고객 이름 *</Text>
          <TextInput
            style={styles.input}
            value={formName}
            onChangeText={setFormName}
            placeholder="예) 홍길동"
            testID="reservation-name-input"
          />

          <Text style={styles.label}>연락처</Text>
          <TextInput
            style={styles.input}
            value={formPhone}
            onChangeText={setFormPhone}
            placeholder="010-0000-0000"
            keyboardType="phone-pad"
            testID="reservation-phone-input"
          />

          <View style={styles.row}>
            <View style={styles.rowItem}>
              <Text style={styles.label}>시작 시간 *</Text>
              <TextInput
                style={styles.input}
                value={formTime}
                onChangeText={setFormTime}
                placeholder="14:00"
                testID="reservation-time-input"
              />
            </View>
            <View style={styles.rowItem}>
              <Text style={styles.label}>소요 시간(분) *</Text>
              <TextInput
                style={styles.input}
                value={formDuration}
                onChangeText={setFormDuration}
                keyboardType="number-pad"
                testID="reservation-duration-input"
              />
            </View>
          </View>

          <Text style={styles.label}>메모</Text>
          <TextInput
            style={[styles.input, styles.multilineInput]}
            value={formMemo}
            onChangeText={setFormMemo}
            multiline
            testID="reservation-memo-input"
          />

          {formError ? (
            <Text style={styles.errorText} testID="reservation-form-error">
              {formError}
            </Text>
          ) : null}

          <View style={styles.formActions}>
            <Pressable
              style={styles.secondaryButton}
              onPress={() => {
                setShowForm(false);
                setFormError(null);
              }}
              testID="cancel-add-reservation"
            >
              <Text style={styles.secondaryButtonText}>취소</Text>
            </Pressable>
            <Pressable
              style={[styles.submitButton, actionStatus === 'submitting' && styles.submitButtonDisabled]}
              onPress={handleAddReservation}
              disabled={actionStatus === 'submitting'}
              testID="submit-add-reservation"
            >
              {actionStatus === 'submitting' ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text style={styles.submitButtonText}>예약 추가</Text>
              )}
            </Pressable>
          </View>
        </ScrollView>
      ) : (
        <Pressable style={styles.fab} onPress={() => setShowForm(true)} testID="open-add-reservation">
          <Text style={styles.fabText}>+ 예약 추가</Text>
        </Pressable>
      )}
    </View>
  );
}

function ReservationCard({
  item,
  onChangeStatus,
}: {
  item: Reservation;
  onChangeStatus: (id: string, status: ReservationStatus) => void;
}) {
  const time = item.start_at.slice(11, 16);
  const endTime = item.end_at.slice(11, 16);
  const badgeStyle =
    item.status === 'confirmed'
      ? styles.badgeConfirmed
      : item.status === 'cancelled'
      ? styles.badgeCancelled
      : styles.badgePending;
  const badgeTextStyle =
    item.status === 'confirmed'
      ? styles.badgeTextConfirmed
      : item.status === 'cancelled'
      ? styles.badgeTextCancelled
      : styles.badgeTextPending;

  return (
    <View style={styles.card} testID={`reservation-card-${item.id}`}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardTime}>
          {time} - {endTime}
        </Text>
        <View style={[styles.badge, badgeStyle]}>
          <Text style={[styles.badgeText, badgeTextStyle]}>{STATUS_LABEL[item.status]}</Text>
        </View>
      </View>
      <Text style={styles.cardName}>{item.customer_name}</Text>
      {item.customer_phone ? <Text style={styles.cardSubtext}>{item.customer_phone}</Text> : null}
      {item.memo ? <Text style={styles.cardSubtext}>{item.memo}</Text> : null}

      {item.status !== 'cancelled' ? (
        <View style={styles.cardActions}>
          {item.status === 'pending' ? (
            <Pressable onPress={() => onChangeStatus(item.id, 'confirmed')} testID={`confirm-${item.id}`}>
              <Text style={styles.cardActionConfirm}>확정하기</Text>
            </Pressable>
          ) : null}
          <Pressable onPress={() => onChangeStatus(item.id, 'cancelled')} testID={`cancel-${item.id}`}>
            <Text style={styles.cardActionCancel}>취소하기</Text>
          </Pressable>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: theme.colors.bg,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingHorizontal: 20,
    paddingTop: 56,
    paddingBottom: 12,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: theme.colors.ink900,
  },
  subtitle: {
    fontSize: 12,
    color: theme.colors.ink400,
    marginTop: 2,
  },
  headerLink: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.accent,
    paddingVertical: 4,
  },
  weekNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  weekNavArrow: {
    fontSize: 22,
    color: theme.colors.ink600,
    paddingHorizontal: 12,
  },
  weekLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.ink900,
  },
  dayStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  dayCell: {
    width: 42,
    height: 58,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  dayCellSelected: {
    backgroundColor: theme.colors.ink900,
  },
  dayWeekday: {
    fontSize: 11,
    color: theme.colors.ink400,
  },
  dayNumber: {
    fontSize: 15,
    fontWeight: '600',
    color: theme.colors.ink900,
  },
  dayNumberToday: {
    color: theme.colors.accent,
  },
  dayTextSelected: {
    color: '#fff',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  list: {
    paddingHorizontal: 16,
    paddingBottom: 120,
    gap: 12,
  },
  emptyText: {
    textAlign: 'center',
    color: theme.colors.ink400,
    marginTop: 40,
    fontSize: 14,
  },
  card: {
    backgroundColor: theme.colors.surface,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 14,
    padding: 16,
    gap: 4,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cardTime: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.ink900,
  },
  cardName: {
    fontSize: 15,
    fontWeight: '600',
    color: theme.colors.ink900,
    marginTop: 4,
  },
  cardSubtext: {
    fontSize: 13,
    color: theme.colors.ink600,
  },
  cardActions: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 10,
  },
  cardActionConfirm: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.success,
  },
  cardActionCancel: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.danger,
  },
  badge: {
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  badgePending: {
    backgroundColor: theme.colors.accentTint,
  },
  badgeTextPending: {
    color: theme.colors.accent,
  },
  badgeConfirmed: {
    backgroundColor: theme.colors.successTint,
  },
  badgeTextConfirmed: {
    color: theme.colors.success,
  },
  badgeCancelled: {
    backgroundColor: theme.colors.dangerTint,
  },
  badgeTextCancelled: {
    color: theme.colors.danger,
  },
  errorText: {
    color: theme.colors.danger,
    fontSize: 13,
    textAlign: 'center',
  },
  fab: {
    position: 'absolute',
    bottom: 24,
    alignSelf: 'center',
    backgroundColor: theme.colors.ink900,
    borderRadius: 999,
    paddingHorizontal: 24,
    paddingVertical: 14,
  },
  fabText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  formSheet: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    maxHeight: '75%',
    backgroundColor: theme.colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderWidth: 1,
    borderColor: theme.colors.border,
  },
  formSheetContent: {
    padding: 20,
    paddingBottom: 32,
    gap: 4,
  },
  formTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: theme.colors.ink900,
    marginBottom: 8,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: theme.colors.ink900,
    marginTop: 12,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: theme.colors.ink900,
    backgroundColor: theme.colors.surface,
  },
  multilineInput: {
    minHeight: 70,
    textAlignVertical: 'top',
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  rowItem: {
    flex: 1,
  },
  formActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  secondaryButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
  },
  secondaryButtonText: {
    fontSize: 15,
    fontWeight: '600',
    color: theme.colors.ink900,
  },
  submitButton: {
    flex: 1,
    backgroundColor: theme.colors.ink900,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
  },
  submitButtonDisabled: {
    opacity: 0.6,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
});
