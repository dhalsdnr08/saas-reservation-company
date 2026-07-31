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
import StatusBadge from '../components/StatusBadge';
import { formatDateKeyLabel, formatTimeRange } from '../lib/date';
import { formatPriceWon } from '../lib/format';
import { useNotificationInboxStore } from '../store/useNotificationInboxStore';
import { useReservationCalendarStore } from '../store/useReservationCalendarStore';
import { Reservation, ReservationStatus } from '../types/reservation';
import { Shop } from '../types/shop';
import { ShopRole } from '../store/useCurrentShopStore';
import { colors } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';
import { typography } from '../theme/typography';

const STATUS_LABEL: Record<ReservationStatus, string> = {
  pending: '대기',
  confirmed: '확정',
  cancelled: '취소',
};

const UNASSIGNED_LABEL = '담당 미배정';

interface ReservationCalendarScreenProps {
  shop: Shop;
  role: ShopRole;
  staffId: string | null;
  onManageStaff?: () => void;
  onManageServices?: () => void;
  onOpenNotifications?: () => void;
  onManageCustomers?: () => void;
}

export default function ReservationCalendarScreen({
  shop,
  role,
  staffId,
  onManageStaff,
  onManageServices,
  onOpenNotifications,
  onManageCustomers,
}: ReservationCalendarScreenProps) {
  const unreadNotificationCount = useNotificationInboxStore((state) => state.unreadCount);
  const {
    selectedDate,
    reservations,
    listStatus,
    listErrorMessage,
    staffOptions,
    serviceOptions,
    formVisible,
    form,
    formStatus,
    formErrorMessage,
    actionPendingId,
    shiftSelectedDate,
    fetchReservations,
    fetchStaffOptions,
    fetchServiceOptions,
    toggleForm,
    setFormField,
    submitReservation,
    updateStatus,
  } = useReservationCalendarStore();

  useEffect(() => {
    fetchReservations(shop.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shop.id, selectedDate]);

  useEffect(() => {
    fetchStaffOptions(shop.id);
    fetchServiceOptions(shop.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shop.id]);

  // 직원 계정은 새 예약을 열 때마다 담당자가 항상 자기 자신으로 고정된다(남의 예약으로 등록 불가 — RLS로도 강제됨).
  useEffect(() => {
    if (formVisible && role === 'staff' && form.staffId !== staffId) {
      setFormField('staffId', staffId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formVisible, role, staffId]);

  const staffNameById = new Map(staffOptions.map((member) => [member.id, member.name]));

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.header}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.shopName}>{shop.name}</Text>
            <Text style={styles.headerTitle}>예약 캘린더</Text>
          </View>
          <View style={styles.headerActions}>
            {onOpenNotifications ? (
              <Pressable
                style={styles.manageStaffButton}
                onPress={onOpenNotifications}
                testID="open-notifications-button"
              >
                <Text style={styles.manageStaffButtonText}>알림</Text>
                {unreadNotificationCount > 0 ? (
                  <View style={styles.unreadBadge} testID="notification-unread-badge">
                    <Text style={styles.unreadBadgeText}>
                      {unreadNotificationCount > 9 ? '9+' : unreadNotificationCount}
                    </Text>
                  </View>
                ) : null}
              </Pressable>
            ) : null}
            {onManageServices ? (
              <Pressable style={styles.manageStaffButton} onPress={onManageServices} testID="manage-services-button">
                <Text style={styles.manageStaffButtonText}>서비스 관리</Text>
              </Pressable>
            ) : null}
            {onManageCustomers ? (
              <Pressable style={styles.manageStaffButton} onPress={onManageCustomers} testID="manage-customers-button">
                <Text style={styles.manageStaffButtonText}>고객</Text>
              </Pressable>
            ) : null}
            {onManageStaff ? (
              <Pressable style={styles.manageStaffButton} onPress={onManageStaff} testID="manage-staff-button">
                <Text style={styles.manageStaffButtonText}>직원 관리</Text>
              </Pressable>
            ) : null}
          </View>
        </View>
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
              staffName={item.staff_id ? staffNameById.get(item.staff_id) ?? null : null}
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

          <Text style={styles.label}>서비스 *</Text>
          {serviceOptions.length === 0 ? (
            <Text style={styles.assignedSelfText} testID="reservation-service-empty">
              등록된 서비스가 없습니다. "서비스 관리"에서 먼저 서비스를 등록해주세요.
            </Text>
          ) : (
            <View style={styles.chipRow}>
              {serviceOptions.map((service) => {
                const selected = form.serviceId === service.id;
                return (
                  <Pressable
                    key={service.id}
                    onPress={() => setFormField('serviceId', service.id)}
                    style={[styles.chip, selected && styles.chipSelected]}
                    testID={`reservation-service-chip-${service.id}`}
                  >
                    <Text style={[styles.chipText, selected && styles.chipTextSelected]}>
                      {service.name} · {service.duration_minutes}분 · {formatPriceWon(service.price)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          )}

          <Text style={styles.label}>시작 시각 (HH:mm) *</Text>
          <TextInput
            style={styles.input}
            placeholder="14:00"
            value={form.startTime}
            onChangeText={(text) => setFormField('startTime', text)}
            testID="reservation-start-time-input"
          />

          <Text style={styles.label}>담당 직원</Text>
          {role === 'staff' ? (
            <Text style={styles.assignedSelfText} testID="reservation-staff-self">
              나 ({staffOptions.find((member) => member.id === staffId)?.name ?? '담당자'})
            </Text>
          ) : staffOptions.length === 0 ? (
            <Text style={styles.assignedSelfText}>초대한 직원이 없어 미배정으로 등록됩니다.</Text>
          ) : (
            <View style={styles.chipRow}>
              <Pressable
                onPress={() => setFormField('staffId', null)}
                style={[styles.chip, form.staffId === null && styles.chipSelected]}
                testID="staff-chip-unassigned"
              >
                <Text style={[styles.chipText, form.staffId === null && styles.chipTextSelected]}>
                  {UNASSIGNED_LABEL}
                </Text>
              </Pressable>
              {staffOptions.map((member) => {
                const selected = form.staffId === member.id;
                return (
                  <Pressable
                    key={member.id}
                    onPress={() => setFormField('staffId', member.id)}
                    style={[styles.chip, selected && styles.chipSelected]}
                    testID={`staff-chip-${member.id}`}
                  >
                    <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{member.name}</Text>
                  </Pressable>
                );
              })}
            </View>
          )}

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
              <ActivityIndicator color={colors.surface} />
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
  staffName: string | null;
  isPending: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

function ReservationRow({ reservation, staffName, isPending, onConfirm, onCancel }: ReservationRowProps) {
  const canConfirm = reservation.status === 'pending';
  const canCancel = reservation.status !== 'cancelled';

  return (
    <View style={styles.row} testID={`reservation-row-${reservation.id}`}>
      <View style={styles.rowHeader}>
        <Text style={styles.rowTime}>{formatTimeRange(reservation.start_at, reservation.end_at)}</Text>
        <StatusBadge status={reservation.status} label={STATUS_LABEL[reservation.status]} />
      </View>
      <Text style={styles.rowService}>{reservation.service_name}</Text>
      <Text style={styles.rowStaff} testID={`reservation-staff-${reservation.id}`}>
        {staffName ?? UNASSIGNED_LABEL}
      </Text>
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
            style={[styles.rowActionButton, styles.rowActionButtonCancel]}
            onPress={onCancel}
            disabled={isPending}
            testID={`cancel-reservation-${reservation.id}`}
          >
            {isPending ? (
              <ActivityIndicator size="small" />
            ) : (
              <Text style={[styles.rowActionText, styles.rowActionTextCancel]}>취소</Text>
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
    backgroundColor: colors.bg,
  },
  header: {
    paddingTop: 64,
    paddingHorizontal: spacing.xxl - 4,
    paddingBottom: spacing.md,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  shopName: {
    fontSize: typography.body.fontSize,
    color: colors.ink600,
  },
  headerTitle: {
    fontSize: typography.display.fontSize,
    fontWeight: typography.display.fontWeight,
    letterSpacing: typography.display.letterSpacing,
    color: colors.ink900,
  },
  headerActions: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  manageStaffButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    minHeight: 44,
    justifyContent: 'center',
  },
  manageStaffButtonText: {
    fontSize: typography.caption.fontSize + 1,
    fontWeight: '600',
    color: colors.ink900,
  },
  unreadBadge: {
    minWidth: 18,
    height: 18,
    borderRadius: radius.pill,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  unreadBadgeText: {
    fontSize: typography.micro.fontSize,
    fontWeight: '700',
    color: colors.surface,
  },
  dateNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xxl - 4,
    paddingBottom: spacing.md,
  },
  dateNavButton: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    minHeight: 44,
    justifyContent: 'center',
  },
  dateNavButtonText: {
    fontSize: typography.caption.fontSize + 1,
    color: colors.ink600,
  },
  dateLabel: {
    fontSize: typography.body.fontSize,
    fontWeight: typography.label.fontWeight,
    color: colors.ink900,
  },
  listLoading: {
    marginTop: spacing.xxl - 4,
  },
  emptyText: {
    textAlign: 'center',
    marginTop: spacing.xxl + 4,
    color: colors.ink600,
    fontSize: typography.body.fontSize,
  },
  listContent: {
    paddingHorizontal: spacing.xxl - 4,
    paddingBottom: spacing.lg,
    gap: spacing.md,
  },
  row: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.lg - 2,
    marginBottom: spacing.md,
    gap: spacing.xs,
    backgroundColor: colors.surface,
  },
  rowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rowTime: {
    fontSize: typography.body.fontSize,
    fontWeight: '700',
    color: colors.ink900,
  },
  rowService: {
    fontSize: typography.body.fontSize,
    fontWeight: '600',
    color: colors.ink900,
    marginTop: spacing.xs,
  },
  rowStaff: {
    fontSize: typography.caption.fontSize,
    color: colors.ink400,
  },
  rowCustomer: {
    fontSize: typography.caption.fontSize + 1,
    color: colors.ink600,
  },
  rowMemo: {
    fontSize: typography.caption.fontSize,
    color: colors.ink400,
    marginTop: 2,
  },
  rowActions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.sm + 2,
  },
  rowActionButton: {
    borderWidth: 1,
    borderColor: colors.ink900,
    borderRadius: radius.md,
    paddingHorizontal: spacing.lg - 2,
    paddingVertical: spacing.sm - 2,
    minHeight: 44,
    justifyContent: 'center',
  },
  rowActionButtonCancel: {
    borderColor: colors.ink400,
  },
  rowActionText: {
    fontSize: typography.caption.fontSize + 1,
    fontWeight: '600',
    color: colors.ink900,
  },
  rowActionTextCancel: {
    color: colors.ink400,
  },
  addButton: {
    marginHorizontal: spacing.xxl - 4,
    marginBottom: spacing.md,
    backgroundColor: colors.ink900,
    borderRadius: radius.lg,
    paddingVertical: spacing.md + 2,
    alignItems: 'center',
    minHeight: 44,
    justifyContent: 'center',
  },
  addButtonText: {
    color: colors.surface,
    fontSize: typography.label.fontSize + 1,
    fontWeight: typography.label.fontWeight,
  },
  form: {
    maxHeight: 420,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  formContent: {
    padding: spacing.xxl - 4,
    gap: spacing.xs,
    backgroundColor: colors.bg,
  },
  label: {
    fontSize: typography.label.fontSize,
    fontWeight: typography.label.fontWeight,
    color: colors.ink900,
    marginTop: spacing.md,
    marginBottom: spacing.sm - 2,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    fontSize: typography.body.fontSize,
    color: colors.ink900,
    backgroundColor: colors.surface,
  },
  multilineInput: {
    minHeight: 70,
    textAlignVertical: 'top',
  },
  assignedSelfText: {
    fontSize: typography.body.fontSize,
    color: colors.ink600,
  },
  memoNotice: {
    fontSize: typography.micro.fontSize,
    color: colors.accent,
    marginBottom: spacing.xs,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.lg - 2,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
  },
  chipSelected: {
    backgroundColor: colors.ink900,
    borderColor: colors.ink900,
  },
  chipText: {
    fontSize: typography.caption.fontSize + 1,
    color: colors.ink600,
  },
  chipTextSelected: {
    color: colors.surface,
  },
  errorText: {
    color: colors.danger,
    fontSize: typography.caption.fontSize + 1,
    marginTop: spacing.lg,
    marginHorizontal: spacing.xxl - 4,
  },
  submitButton: {
    marginTop: spacing.xl,
    backgroundColor: colors.ink900,
    borderRadius: radius.lg,
    paddingVertical: spacing.md + 2,
    alignItems: 'center',
    minHeight: 44,
    justifyContent: 'center',
  },
  submitButtonDisabled: {
    backgroundColor: colors.border,
  },
  submitButtonText: {
    color: colors.surface,
    fontSize: typography.label.fontSize + 1,
    fontWeight: typography.label.fontWeight,
  },
});
