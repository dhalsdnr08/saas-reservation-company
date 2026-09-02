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
import ReservationPreviewRow from '../components/ReservationPreviewRow';
import ReservationRow, { UNASSIGNED_LABEL } from '../components/ReservationRow';
import StaffAvatar from '../components/StaffAvatar';
import StaffColumnCalendar from '../components/StaffColumnCalendar';
import TimelineReservationList from '../components/TimelineReservationList';
import WeekDayStrip from '../components/WeekDayStrip';
import { formatDateKeyLabel, formatMonthLabel, monthKeyFromDateKey, todayDateKey } from '../lib/date';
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
    if (mode === 'month') {
      ensureMonthLoaded(shop.id);
      // 2026-08-26 — 새 시안(L-04)은 월 그리드 아래에 항상 선택된 날짜의 리스트가 인라인으로 보인다
      // (팝업 없음, 아래 렌더링 참고). 처음 월별 뷰에 들어왔고 아직 아무 날짜도 선택 안 했다면,
      // 보고 있는 달이 이번 달일 때만 "오늘"을 기본 선택해 리스트가 비어 보이지 않게 한다 — 다른
      // 달을 보는 중이면 그 달의 "오늘"이 없으므로 자동 선택하지 않는다(사용자가 직접 탭해야 함).
      if (popupDateKey === null && monthKeyFromDateKey(todayDateKey()) === monthKey) {
        openPopup(shop.id, todayDateKey());
      }
    }
  };

  // 월별 뷰의 인라인 리스트 헤더 "전화 예약 등록" — 그 날짜의 일별 뷰로 넘어가면서 새 예약 폼을
  // 바로 연다(기존 팝업의 "일별 상세보기"에 폼 오픈까지 얹은 동작).
  const handleQuickBookFromMonth = () => {
    if (!popupDateKey) return;
    setSelectedDate(popupDateKey);
    setViewMode('day');
    if (!formVisible) toggleForm();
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
        <>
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
          {/* 2026-08-26 신규(L-02) — 같은 주 안에서는 이전/다음날 버튼 대신 바로 탭으로 이동. */}
          <WeekDayStrip
            selectedDateKey={selectedDate}
            onSelect={setSelectedDate}
            testID="calendar-week-strip"
          />
        </>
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
              selectedDateKey={popupDateKey}
              onDayPress={(dateKey) => (dateKey === popupDateKey ? closePopup() : openPopup(shop.id, dateKey))}
              testID="month-calendar-grid"
            />

            {/* 2026-08-26(L-04) — 날짜 탭 → 모달 팝업 대신 그리드 아래 인라인으로 보여준다. 그리드
                자체 높이는 안 바뀌므로(팝업을 도입했던 이유, MonthDayPopup.tsx 옛 주석 참고) 인라인으로
                펼쳐도 그리드 레이아웃이 깨지지 않는다 — 그 전제가 깨지지 않는 걸 확인하고 되돌렸다. */}
            {popupDateKey ? (
              <View style={styles.monthSelectedSection} testID="month-selected-day-section">
                <View style={styles.monthSelectedHeader}>
                  <View style={styles.monthSelectedHeaderLeft}>
                    <Text style={styles.monthSelectedTitle}>{formatDateKeyLabel(popupDateKey)}</Text>
                    <Text style={styles.monthSelectedCount}>{popupReservations.length}건</Text>
                  </View>
                  <Pressable
                    style={styles.monthQuickBookButton}
                    onPress={handleQuickBookFromMonth}
                    testID="month-quick-book"
                  >
                    <Text style={styles.monthQuickBookText}>전화 예약 등록</Text>
                  </Pressable>
                </View>

                {popupStatus === 'loading' ? (
                  <ActivityIndicator testID="month-selected-day-loading" />
                ) : popupStatus === 'error' ? (
                  <Text style={styles.errorText} testID="month-selected-day-error">
                    {popupErrorMessage}
                  </Text>
                ) : popupReservations.length === 0 ? (
                  <Text style={styles.monthSelectedEmpty} testID="month-selected-day-empty">
                    이 날짜엔 예약이 없어요
                  </Text>
                ) : (
                  popupReservations.map((reservation) => (
                    <ReservationPreviewRow
                      key={reservation.id}
                      reservation={reservation}
                      testID={`month-selected-reservation-${reservation.id}`}
                    />
                  ))
                )}
              </View>
            ) : null}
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
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  // 2026-08-26 — 화면 좌우 여백을 24px(spacing.xxl-4)에서 16px(spacing.lg)로 좁혔다. 새 시안은
  // 모든 화면이 16px 여백을 쓰는데(홈 화면도 이미 16으로 맞춤) 이 화면만 옛 24px가 그대로 남아
  // 있었다 — 아래 다른 섹션(뷰모드 토글/날짜 네비/필터行/리스트/그리드/폼) 전부 동일하게 맞춘다.
  header: {
    paddingTop: 64,
    paddingHorizontal: spacing.lg,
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
    paddingHorizontal: spacing.lg,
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
    paddingHorizontal: spacing.lg,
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
    marginTop: spacing.lg,
  },
  filterRow: {
    flexGrow: 0,
    paddingHorizontal: spacing.lg,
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
  // 2026-08-26 — 필터칩 선택색을 ink900(중립 필터/세그먼트 톤)에서 accent로 바꿔 새 시안의
  // "선택=브랜드색" 언어에 맞췄다(다인 타임라인 L-03의 언더라인 탭과 같은 원칙, 5-1절과 동일).
  // 칩 자체 형태(필/보더)는 그대로 유지 — 그리드 뷰("전체" 선택)를 없애지 않고 유지하는 결정과
  // 함께, 구조를 바꾸는 대신 색만 새 시안에 맞춘다.
  filterChipSelected: {
    backgroundColor: colors.accentTint,
    borderColor: colors.accent,
  },
  filterChipText: {
    fontSize: typography.caption.fontSize + 1,
    color: colors.ink600,
  },
  filterChipTextSelected: {
    color: colors.accent,
    fontWeight: '600',
  },
  emptyState: {
    marginTop: spacing.xxl + 4,
    paddingHorizontal: spacing.xxl,
  },
  listContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    gap: spacing.md,
  },
  gridWrapper: {
    flex: 1,
  },
  gridWrapperContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
  },
  monthGridContent: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.lg,
    gap: spacing.lg,
  },
  monthSelectedSection: {
    gap: spacing.sm,
  },
  monthSelectedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  monthSelectedHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: spacing.xs,
  },
  monthSelectedTitle: {
    fontSize: typography.title.fontSize,
    fontWeight: typography.title.fontWeight,
    color: colors.ink900,
  },
  monthSelectedCount: {
    fontSize: typography.caption.fontSize,
    color: colors.ink400,
  },
  monthQuickBookButton: {
    backgroundColor: colors.accentTint,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    minHeight: 44,
    justifyContent: 'center',
  },
  monthQuickBookText: {
    fontSize: typography.caption.fontSize + 1,
    fontWeight: '600',
    color: colors.accent,
  },
  monthSelectedEmpty: {
    fontSize: typography.body.fontSize,
    color: colors.ink600,
  },
  addButton: {
    marginHorizontal: spacing.lg,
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
    padding: spacing.lg,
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
    // 2026-08-26 — accent가 더 이상 "주목" 의미를 겸하지 않아 warning으로 교체.
    color: colors.warning,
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
    marginHorizontal: spacing.lg,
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
