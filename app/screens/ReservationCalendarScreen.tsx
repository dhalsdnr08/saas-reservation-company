import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import EmptyState from '../components/EmptyState';
import MonthCalendarGrid from '../components/MonthCalendarGrid';
import MonthDayPopup from '../components/MonthDayPopup';
import ReservationRow, { UNASSIGNED_LABEL } from '../components/ReservationRow';
import StaffAvatar from '../components/StaffAvatar';
import StaffColumnCalendar from '../components/StaffColumnCalendar';
import TimelineReservationList from '../components/TimelineReservationList';
import { formatDateKeyLabel, formatMonthLabel, todayDateKey } from '../lib/date';
import { formatPriceWon } from '../lib/format';
import { useMonthlyCalendarStore } from '../store/useMonthlyCalendarStore';
import { useReservationCalendarStore } from '../store/useReservationCalendarStore';
import { Shop } from '../types/shop';
import { ShopRole } from '../store/useCurrentShopStore';
import { colors } from '../theme/colors';
import { spacing, radius } from '../theme/spacing';
import { typography } from '../theme/typography';

// 일별/월별 뷰 전환(백로그 15번, outbox/design-calendar-monthly-view-2026-08-09.md 1절).
type ViewMode = 'day' | 'month';

// 활성 직원이 이 인원 이상이면 단일 리스트 대신 직원별 컬럼 캘린더로 전환한다(0~1명은 컬럼으로
// 나눌 대상이 없어 헤더 행만 추가되면 오히려 복잡해짐 — outbox/design-staff-column-calendar-2026-08-06.md 0절).
const COLUMN_CALENDAR_MIN_STAFF = 2;

// 활성 직원이 이 인원 이상이면 컬럼 그리드 위에 단일 선택 필터칩("전체"/직원별)을 추가로 노출한다.
// "전체" 선택 시 컬럼 그리드가 화면 밖으로 넘치는(가로 스크롤) 상황을 직원 1명으로 좁혀서 피할 수
// 있게 하는 것이 이 필터칩의 존재 이유(outbox/design-calendar-daily-views-2026-08-09.md 6절,
// 권장값 3을 개발 부서가 그대로 채택).
const FILTER_CHIP_MIN_STAFF = 3;

interface ReservationCalendarScreenProps {
  shop: Shop;
  role: ShopRole;
  staffId: string | null;
}

export default function ReservationCalendarScreen({ shop, role, staffId }: ReservationCalendarScreenProps) {
  const {
    selectedDate,
    reservations,
    listStatus,
    listErrorMessage,
    staffOptions,
    allStaffNameById,
    serviceOptions,
    formVisible,
    form,
    formStatus,
    formErrorMessage,
    actionPendingId,
    shiftSelectedDate,
    setSelectedDate,
    fetchReservations,
    fetchStaffOptions,
    fetchServiceOptions,
    toggleForm,
    openFormPrefilled,
    setFormField,
    submitReservation,
    updateStatus,
  } = useReservationCalendarStore();

  // 직원별 컬럼 캘린더에서 예약 블록을 탭하면 그리드 바로 아래에 상세(ReservationRow)가 펼쳐진다.
  // 순수 UI 상태라 스토어가 아닌 화면 로컬 상태로 둔다(설계 문서 2절).
  const [selectedReservationId, setSelectedReservationId] = useState<string | null>(null);

  // 3명 이상 필터칩의 단일 선택 상태(화면 로컬 state로 충분 — 설계 문서 8절). 날짜가 바뀌면
  // "전체"로 리셋한다(다른 날짜에서 고른 직원이 이 날짜엔 예약이 아예 없어 빈 화면처럼 보이는
  // 혼선을 피하기 위한 개발 판단, 설계 문서가 둘 다 허용).
  const [staffFilter, setStaffFilter] = useState<'all' | string>('all');

  // 일별/월별 뷰 전환. selectedDate와 독립적으로 관리하고, "일별 상세보기"를 눌렀을 때만
  // selectedDate를 갱신한다(15번 설계 문서 9절).
  const [viewMode, setViewMode] = useState<ViewMode>('day');

  const {
    monthKey,
    status: monthStatus,
    errorMessage: monthErrorMessage,
    aggregatesByDate,
    popupDateKey,
    popupStatus,
    popupErrorMessage,
    popupReservations,
    ensureMonthLoaded,
    goToMonth,
    openPopup,
    closePopup,
  } = useMonthlyCalendarStore();

  useEffect(() => {
    fetchReservations(shop.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shop.id, selectedDate]);

  useEffect(() => {
    setSelectedReservationId(null);
    setStaffFilter('all');
  }, [selectedDate]);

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

  // 분기 임계값(설계 문서 6절 표): 0~1명=타임라인 리스트, 2명=컬럼 그리드(필터칩 없음),
  // 3명 이상=필터칩 + 분기 렌더("전체"=컬럼 그리드, 직원 1명 선택=타임라인 리스트로 스위칭).
  const showFilterChips = staffOptions.length >= FILTER_CHIP_MIN_STAFF;
  const showColumnCalendar = showFilterChips
    ? staffFilter === 'all'
    : staffOptions.length >= COLUMN_CALENDAR_MIN_STAFF;
  const timelineReservations =
    showFilterChips && staffFilter !== 'all' ? reservations.filter((item) => item.staff_id === staffFilter) : reservations;
  const selectedReservation = reservations.find((item) => item.id === selectedReservationId) ?? null;
  const isSelectedToday = selectedDate === todayDateKey();

  const handleViewModeChange = (mode: ViewMode) => {
    setViewMode(mode);
    if (mode === 'month') ensureMonthLoaded(shop.id);
  };

  const handleViewDayFromPopup = () => {
    if (popupDateKey) setSelectedDate(popupDateKey);
    setViewMode('day');
    closePopup();
  };

  return (
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <View style={styles.header}>
        <Text style={styles.shopName}>{shop.name}</Text>
        <Text style={styles.headerTitle}>예약 캘린더</Text>
      </View>

      <View style={styles.viewModeToggle} testID="view-mode-toggle">
        <Pressable
          style={[styles.viewModePill, viewMode === 'day' && styles.viewModePillSelected]}
          onPress={() => handleViewModeChange('day')}
          testID="view-mode-day"
        >
          <Text style={[styles.viewModePillText, viewMode === 'day' && styles.viewModePillTextSelected]}>일별</Text>
        </Pressable>
        <Pressable
          style={[styles.viewModePill, viewMode === 'month' && styles.viewModePillSelected]}
          onPress={() => handleViewModeChange('month')}
          testID="view-mode-month"
        >
          <Text style={[styles.viewModePillText, viewMode === 'month' && styles.viewModePillTextSelected]}>월별</Text>
        </Pressable>
      </View>

      {viewMode === 'day' ? (
        <View style={styles.dateNav}>
          <Pressable style={styles.dateNavButton} onPress={() => shiftSelectedDate(-1)} testID="prev-day-button">
            <Text style={styles.dateNavArrowText}>‹ 이전날</Text>
          </Pressable>
          <Text style={styles.dateLabel} testID="selected-date-label">
            {formatDateKeyLabel(selectedDate)}
          </Text>
          <Pressable style={styles.dateNavButton} onPress={() => shiftSelectedDate(1)} testID="next-day-button">
            <Text style={styles.dateNavArrowText}>다음날 ›</Text>
          </Pressable>
        </View>
      ) : (
        <View style={styles.dateNav}>
          <Pressable
            style={styles.dateNavButton}
            onPress={() => goToMonth(shop.id, -1)}
            testID="prev-month-button"
          >
            <Text style={styles.dateNavArrowText}>‹ 이전달</Text>
          </Pressable>
          <Text style={styles.dateLabel} testID="selected-month-label">
            {formatMonthLabel(monthKey)}
          </Text>
          <Pressable
            style={styles.dateNavButton}
            onPress={() => goToMonth(shop.id, 1)}
            testID="next-month-button"
          >
            <Text style={styles.dateNavArrowText}>다음달 ›</Text>
          </Pressable>
        </View>
      )}

      {viewMode === 'month' ? (
        monthStatus === 'loading' ? (
          <ActivityIndicator style={styles.listLoading} testID="month-grid-loading" />
        ) : monthStatus === 'error' ? (
          <Text style={styles.errorText} testID="month-grid-error">
            {monthErrorMessage}
          </Text>
        ) : (
          <ScrollView contentContainerStyle={styles.monthGridContent}>
            <MonthCalendarGrid
              monthKey={monthKey}
              aggregatesByDate={aggregatesByDate}
              onDayPress={(dateKey) => openPopup(shop.id, dateKey)}
              testID="month-calendar-grid"
            />
          </ScrollView>
        )
      ) : listStatus === 'loading' ? (
        <ActivityIndicator style={styles.listLoading} />
      ) : listStatus === 'error' ? (
        <Text style={styles.errorText} testID="reservation-list-error">
          {listErrorMessage}
        </Text>
      ) : (
        <>
          {showFilterChips ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.filterRow}
              testID="staff-filter-row"
            >
              <Pressable
                onPress={() => setStaffFilter('all')}
                style={[styles.filterChip, staffFilter === 'all' && styles.filterChipSelected]}
                testID="staff-filter-chip-all"
              >
                <Text style={[styles.filterChipText, staffFilter === 'all' && styles.filterChipTextSelected]}>
                  전체 {reservations.length}
                </Text>
              </Pressable>
              {staffOptions.map((member, index) => {
                const selected = staffFilter === member.id;
                const count = reservations.filter((item) => item.staff_id === member.id).length;
                return (
                  <Pressable
                    key={member.id}
                    onPress={() => setStaffFilter(member.id)}
                    style={[styles.filterChip, styles.filterChipWithAvatar, selected && styles.filterChipSelected]}
                    testID={`staff-filter-chip-${member.id}`}
                  >
                    <StaffAvatar name={member.name} index={index} size={14} />
                    <Text style={[styles.filterChipText, selected && styles.filterChipTextSelected]}>
                      {member.name} {count}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          ) : null}

          {showColumnCalendar ? (
            // 활성 직원 2명 이상(또는 필터칩 "전체" 선택): 그 날 예약이 0건이어도 빈 슬롯을 눌러 바로
            // 등록할 수 있어야 하므로 "예약 없음" 안내 대신 항상 그리드를 보여준다(단일 리스트 분기와의 차이).
            <ScrollView style={styles.gridWrapper} contentContainerStyle={styles.gridWrapperContent}>
              <StaffColumnCalendar
                reservations={reservations}
                staffOptions={staffOptions}
                allStaffNameById={allStaffNameById}
                selectedReservationId={selectedReservationId}
                onSelectReservation={(reservation) =>
                  setSelectedReservationId((prev) => (prev === reservation.id ? null : reservation.id))
                }
                onEmptySlotPress={(prefilledStaffId, time) => openFormPrefilled(prefilledStaffId, time)}
              />
              {selectedReservation ? (
                <ReservationRow
                  reservation={selectedReservation}
                  staffOptions={staffOptions}
                  allStaffNameById={allStaffNameById}
                  isPending={actionPendingId === selectedReservation.id}
                  onConfirm={() => updateStatus(shop.id, selectedReservation.id, 'confirmed')}
                  onCancel={() => updateStatus(shop.id, selectedReservation.id, 'cancelled')}
                />
              ) : null}
            </ScrollView>
          ) : timelineReservations.length === 0 ? (
            // 문구는 선택된 날짜가 실제 오늘일 때만 "오늘은 예약이 없어요"를 쓰고, 그 외 날짜는
            // "이 날짜엔 예약이 없어요"로 분기한다(설계 문서 5절 "문구 정확도" 권고,
            // outbox/design-emptystate-upgrade-2026-08-09.md). CTA는 넣지 않음 — 화면 하단에
            // 상시 노출된 "+ 새 예약" 버튼과 중복되기 때문(같은 문서 2-3절).
            <EmptyState
              icon="calendar"
              title={isSelectedToday ? '오늘은 예약이 없어요' : '이 날짜엔 예약이 없어요'}
              subtitle="새 예약을 등록하고 하루를 시작해보세요"
              size="lg"
              testID="reservation-list-empty"
              style={styles.emptyState}
            />
          ) : (
            <ScrollView testID="reservation-list" contentContainerStyle={styles.listContent}>
              <TimelineReservationList
                reservations={timelineReservations}
                staffOptions={staffOptions}
                allStaffNameById={allStaffNameById}
                actionPendingId={actionPendingId}
                isToday={isSelectedToday}
                onConfirm={(id) => updateStatus(shop.id, id, 'confirmed')}
                onCancel={(id) => updateStatus(shop.id, id, 'cancelled')}
              />
            </ScrollView>
          )}
        </>
      )}

      {viewMode === 'day' ? (
        <Pressable style={styles.addButton} onPress={toggleForm} testID="toggle-add-reservation">
          <Text style={styles.addButtonText}>{formVisible ? '닫기' : '+ 새 예약'}</Text>
        </Pressable>
      ) : null}

      {viewMode === 'day' && formVisible ? (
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
              {staffOptions.map((member, index) => {
                const selected = form.staffId === member.id;
                return (
                  <Pressable
                    key={member.id}
                    onPress={() => setFormField('staffId', member.id)}
                    style={[styles.chip, styles.chipWithAvatar, selected && styles.chipSelected]}
                    testID={`staff-chip-${member.id}`}
                  >
                    <StaffAvatar name={member.name} index={index} size={14} />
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

      <MonthDayPopup
        visible={popupDateKey !== null}
        dateKey={popupDateKey}
        status={popupStatus}
        errorMessage={popupErrorMessage}
        reservations={popupReservations}
        onClose={closePopup}
        onViewDay={handleViewDayFromPopup}
      />
    </KeyboardAvoidingView>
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
  // 일별/월별 세그먼트 토글(백로그 15번) — 기존 필터칩과 다른 시각(선택=ink900 배경, 미선택=배경
  // 없이 ink400 텍스트)으로 4-1절 세그먼트 컨트롤에 가깝게 구성(설계 문서 1절).
  viewModeToggle: {
    flexDirection: 'row',
    gap: spacing.xs,
    paddingHorizontal: spacing.xxl - 4,
    paddingBottom: spacing.md,
  },
  viewModePill: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.pill,
    minHeight: 36,
    justifyContent: 'center',
  },
  viewModePillSelected: {
    backgroundColor: colors.ink900,
  },
  viewModePillText: {
    fontSize: typography.caption.fontSize + 1,
    fontWeight: '600',
    color: colors.ink400,
  },
  viewModePillTextSelected: {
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
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
    minHeight: 44,
    justifyContent: 'center',
  },
  dateNavArrowText: {
    fontSize: typography.caption.fontSize + 1,
    fontWeight: '600',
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
  filterRow: {
    flexGrow: 0,
    paddingHorizontal: spacing.xxl - 4,
    paddingBottom: spacing.md,
  },
  filterChip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.lg - 2,
    paddingVertical: spacing.sm,
    marginRight: spacing.sm,
    backgroundColor: colors.surface,
  },
  filterChipWithAvatar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  filterChipSelected: {
    backgroundColor: colors.ink900,
    borderColor: colors.ink900,
  },
  filterChipText: {
    fontSize: typography.caption.fontSize + 1,
    color: colors.ink600,
  },
  filterChipTextSelected: {
    color: colors.surface,
  },
  emptyState: {
    marginTop: spacing.xxl + 4,
    paddingHorizontal: spacing.xxl,
  },
  listContent: {
    paddingHorizontal: spacing.xxl - 4,
    paddingBottom: spacing.lg,
    gap: spacing.md,
  },
  gridWrapper: {
    flex: 1,
  },
  gridWrapperContent: {
    paddingHorizontal: spacing.xxl - 4,
    paddingBottom: spacing.lg,
  },
  monthGridContent: {
    paddingHorizontal: spacing.xxl - 4,
    paddingBottom: spacing.lg,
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
  chipWithAvatar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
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
