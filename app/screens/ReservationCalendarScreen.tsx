import { useEffect } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { formatDateKeyLabel, formatTimeRange } from '../lib/date';
import { useReservationCalendarStore } from '../store/useReservationCalendarStore';
import { DURATION_OPTIONS, Reservation, ReservationStatus } from '../types/reservation';
import { Shop } from '../types/shop';

const STATUS_LABEL: Record<ReservationStatus, string> = {
  pending: '대기',
  confirmed: '확정',
  cancelled: '취소',
};

interface ReservationCalendarScreenProps {
  shop: Shop;
}

export default function ReservationCalendarScreen({ shop }: ReservationCalendarScreenProps) {
  const {
    selectedDate,
    reservations,
    listStatus,
    listErrorMessage,
    formVisible,
    form,
    formStatus,
    formErrorMessage,
    actionPendingId,
    shiftSelectedDate,
    fetchReservations,
    toggleForm,
    setFormField,
    submitReservation,
    updateStatus,
  } = useReservationCalendarStore();

  useEffect(() => {
    fetchReservations(shop.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shop.id, selectedDate]);

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.header}>
        <Text style={styles.shopName}>{shop.name}</Text>
        <Text style={styles.headerTitle}>예약 캘린더</Text>
      </View>

      <View style={styles.dateNav}>
        <Pressable
          style={styles.dateNavButton}
          onPress={() => shiftSelectedDate(-1)}
          testID="prev-day-button"
        >
          <Text style={styles.dateNavButtonText}>이전 날</Text>
        </Pressable>
        <Text style={styles.dateLabel} testID="selected-date-label">
          {formatDateKeyLabel(selectedDate)}
        </Text>
        <Pressable
          style={styles.dateNavButton}
          onPress={() => shiftSelectedDate(1)}
          testID="next-day-button"
        >
          <Text style={styles.dateNavButtonText}>다음 날</Text>
        </Pressable>
      </View>

      {listStatus === 'loading' ? (
        <ActivityIndicator style={styles.listLoading} />
      ) : listStatus === 'error' ? (
        <Text style={styles.errorText} testID="reservation-list-error">
          {listErrorMessage}
        </Text>
      ) : reservations.length === 0 ? (
        <Text style={styles.emptyText} testID="reservation-list-empty">
          이 날짜에 예약이 없습니다.
        </Text>
      ) : (
        <FlatList
          testID="reservation-list"
          data={reservations}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <ReservationRow
              reservation={item}
              isPending={actionPendingId === item.id}
              onConfirm={() => updateStatus(shop.id, item.id, 'confirmed')}
              onCancel={() => updateStatus(shop.id, item.id, 'cancelled')}
            />
          )}
        />
      )}

      <Pressable style={styles.addButton} onPress={toggleForm} testID="toggle-add-reservation">
        <Text style={styles.addButtonText}>{formVisible ? '닫기' : '+ 새 예약'}</Text>
      </Pressable>

      {formVisible ? (
        <ScrollView style={styles.form} contentContainerStyle={styles.formContent}>
          <Text style={styles.label}>고객명 *</Text>
          <TextInput
            style={styles.input}
            placeholder="예) 홍길동"
            value={form.customerName}
            onChangeText={(text) => setFormField('customerName', text)}
            testID="reservation-customer-name-input"
          />

          <Text style={styles.label}>전화번호</Text>
          <TextInput
            style={styles.input}
            placeholder="010-0000-0000"
            value={form.customerPhone}
            onChangeText={(text) => setFormField('customerPhone', text)}
            keyboardType="phone-pad"
            testID="reservation-customer-phone-input"
          />

          <Text style={styles.label}>서비스명 *</Text>
          <TextInput
            style={styles.input}
            placeholder="예) 골프 개인레슨 1회"
            value={form.serviceName}
            onChangeText={(text) => setFormField('serviceName', text)}
            testID="reservation-service-name-input"
          />

          <Text style={styles.label}>시작 시각 (HH:mm) *</Text>
          <TextInput
            style={styles.input}
            placeholder="14:00"
            value={form.startTime}
            onChangeText={(text) => setFormField('startTime', text)}
            testID="reservation-start-time-input"
          />

          <Text style={styles.label}>소요 시간 *</Text>
          <View style={styles.chipRow}>
            {DURATION_OPTIONS.map((option) => {
              const selected = form.durationMinutes === option.minutes;
              return (
                <Pressable
                  key={option.minutes}
                  onPress={() => setFormField('durationMinutes', option.minutes)}
                  style={[styles.chip, selected && styles.chipSelected]}
                  testID={`duration-chip-${option.minutes}`}
                >
                  <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{option.label}</Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.label}>메모</Text>
          <Text style={styles.memoNotice} testID="reservation-memo-notice">
            민감정보(건강정보 등)는 입력하지 마세요
          </Text>
          <TextInput
            style={[styles.input, styles.multilineInput]}
            placeholder="참고 메모 (선택)"
            value={form.memo}
            onChangeText={(text) => setFormField('memo', text)}
            multiline
            numberOfLines={3}
            testID="reservation-memo-input"
          />

          {formErrorMessage ? (
            <Text style={styles.errorText} testID="reservation-form-error">
              {formErrorMessage}
            </Text>
          ) : null}

          <Pressable
            style={[styles.submitButton, formStatus === 'submitting' && styles.submitButtonDisabled]}
            onPress={() => submitReservation(shop.id)}
            disabled={formStatus === 'submitting'}
            testID="submit-reservation"
          >
            {formStatus === 'submitting' ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.submitButtonText}>예약 등록</Text>
            )}
          </Pressable>
        </ScrollView>
      ) : null}
    </KeyboardAvoidingView>
  );
}

interface ReservationRowProps {
  reservation: Reservation;
  isPending: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

function ReservationRow({ reservation, isPending, onConfirm, onCancel }: ReservationRowProps) {
  const canConfirm = reservation.status === 'pending';
  const canCancel = reservation.status !== 'cancelled';

  return (
    <View style={styles.row} testID={`reservation-row-${reservation.id}`}>
      <View style={styles.rowHeader}>
        <Text style={styles.rowTime}>{formatTimeRange(reservation.start_at, reservation.end_at)}</Text>
        <View style={[styles.statusBadge, styles[`statusBadge_${reservation.status}` as const]]}>
          <Text style={styles.statusBadgeText}>{STATUS_LABEL[reservation.status]}</Text>
        </View>
      </View>
      <Text style={styles.rowService}>{reservation.service_name}</Text>
      <Text style={styles.rowCustomer}>
        {reservation.customer_name}
        {reservation.customer_phone ? ` · ${reservation.customer_phone}` : ''}
      </Text>
      {reservation.memo ? <Text style={styles.rowMemo}>{reservation.memo}</Text> : null}

      <View style={styles.rowActions}>
        {canConfirm ? (
          <Pressable
            style={styles.rowActionButton}
            onPress={onConfirm}
            disabled={isPending}
            testID={`confirm-reservation-${reservation.id}`}
          >
            {isPending ? <ActivityIndicator size="small" /> : <Text style={styles.rowActionText}>확정</Text>}
          </Pressable>
        ) : null}
        {canCancel ? (
          <Pressable
            style={[styles.rowActionButton, styles.rowActionButtonDanger]}
            onPress={onCancel}
            disabled={isPending}
            testID={`cancel-reservation-${reservation.id}`}
          >
            {isPending ? (
              <ActivityIndicator size="small" />
            ) : (
              <Text style={[styles.rowActionText, styles.rowActionTextDanger]}>취소</Text>
            )}
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  header: {
    paddingTop: 64,
    paddingHorizontal: 24,
    paddingBottom: 12,
  },
  shopName: {
    fontSize: 14,
    color: '#666',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
  },
  dateNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingBottom: 12,
  },
  dateNavButton: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  dateNavButtonText: {
    fontSize: 13,
    color: '#333',
  },
  dateLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
  listLoading: {
    marginTop: 24,
  },
  emptyText: {
    textAlign: 'center',
    marginTop: 32,
    color: '#666',
    fontSize: 14,
  },
  listContent: {
    paddingHorizontal: 24,
    paddingBottom: 16,
    gap: 12,
  },
  row: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 12,
    padding: 14,
    marginBottom: 12,
    gap: 4,
  },
  rowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowTime: {
    fontSize: 15,
    fontWeight: '700',
  },
  statusBadge: {
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    backgroundColor: '#eee',
  },
  statusBadge_pending: {
    backgroundColor: '#fff3cd',
  },
  statusBadge_confirmed: {
    backgroundColor: '#d4edda',
  },
  statusBadge_cancelled: {
    backgroundColor: '#f1f1f1',
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#333',
  },
  rowService: {
    fontSize: 15,
    fontWeight: '600',
    marginTop: 4,
  },
  rowCustomer: {
    fontSize: 13,
    color: '#555',
  },
  rowMemo: {
    fontSize: 12,
    color: '#888',
    marginTop: 2,
  },
  rowActions: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },
  rowActionButton: {
    borderWidth: 1,
    borderColor: '#1a1a1a',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  rowActionButtonDanger: {
    borderColor: '#d32f2f',
  },
  rowActionText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1a1a1a',
  },
  rowActionTextDanger: {
    color: '#d32f2f',
  },
  addButton: {
    marginHorizontal: 24,
    marginBottom: 12,
    backgroundColor: '#1a1a1a',
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: 'center',
  },
  addButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  form: {
    maxHeight: 420,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  formContent: {
    padding: 24,
    gap: 4,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#333',
    marginTop: 12,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
  },
  multilineInput: {
    minHeight: 70,
    textAlignVertical: 'top',
  },
  memoNotice: {
    fontSize: 11,
    color: '#d32f2f',
    marginBottom: 4,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  chipSelected: {
    backgroundColor: '#1a1a1a',
    borderColor: '#1a1a1a',
  },
  chipText: {
    fontSize: 13,
    color: '#333',
  },
  chipTextSelected: {
    color: '#fff',
  },
  errorText: {
    color: '#d32f2f',
    fontSize: 13,
    marginTop: 16,
    marginHorizontal: 24,
  },
  submitButton: {
    marginTop: 20,
    backgroundColor: '#1a1a1a',
    borderRadius: 8,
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
