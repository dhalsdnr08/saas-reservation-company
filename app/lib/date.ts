const WEEKDAY_LABELS = ['일', '월', '화', '수', '목', '금', '토'];

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

export function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function todayDateKey(): string {
  return toDateKey(new Date());
}

export function formatDateKeyLabel(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return `${y}년 ${m}월 ${d}일 (${WEEKDAY_LABELS[date.getDay()]})`;
}

// 요일 한 글자 라벨(일/월/화/수/목/금/토) — 요일 스트립(WeekDayStrip)용.
export function weekdayShortLabel(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  return WEEKDAY_LABELS[new Date(y, m - 1, d).getDay()];
}

export function shiftDateKey(dateKey: string, days: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  date.setDate(date.getDate() + days);
  return toDateKey(date);
}

// 이번 주 월요일 날짜키를 반환한다 (홈 대시보드의 "이번 주" 통계 범위 기준, 월요일 시작).
export function startOfWeekDateKey(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  const day = date.getDay(); // 0=일 ... 6=토
  const diffToMonday = day === 0 ? 6 : day - 1;
  date.setDate(date.getDate() - diffToMonday);
  return toDateKey(date);
}

export function combineDateAndTime(dateKey: string, time: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  const [hh, mm] = time.split(':').map(Number);
  return new Date(y, m - 1, d, hh, mm, 0, 0);
}

export function isValidTime(time: string): boolean {
  return /^([01]\d|2[0-3]):([0-5]\d)$/.test(time);
}

export function formatTime(iso: string): string {
  const date = new Date(iso);
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function formatTimeRange(startIso: string, endIso: string): string {
  return `${formatTime(startIso)} - ${formatTime(endIso)}`;
}

export function formatDateTimeShort(iso: string): string {
  const date = new Date(iso);
  return `${date.getMonth() + 1}/${date.getDate()} ${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function formatDateTimeRangeShort(startIso: string, endIso: string): string {
  return `${formatDateTimeShort(startIso)} - ${formatTime(endIso)}`;
}

// 리뷰 화면의 "7월 28일 방문" 같은 짧은 월/일 라벨.
export function formatMonthDayLabel(iso: string): string {
  const date = new Date(iso);
  return `${date.getMonth() + 1}월 ${date.getDate()}일`;
}

// 이번 주(월요일 시작) 범위를 [시작일, 다음주 시작일) 형태로 반환한다. 홈 대시보드의 주간 통계용.
export function currentWeekRangeKeys(dateKey: string = todayDateKey()): [string, string] {
  const [y, m, d] = dateKey.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  const isoWeekday = (date.getDay() + 6) % 7; // 월요일=0 ... 일요일=6
  const start = new Date(date);
  start.setDate(date.getDate() - isoWeekday);
  const end = new Date(start);
  end.setDate(start.getDate() + 7);
  return [toDateKey(start), toDateKey(end)];
}

// 날짜키(YYYY-MM-DD)가 실제로 존재하는 날짜인지 검증한다(예: 2026-02-30 같은 값을 걸러냄).
// 관리자 대시보드의 "직접 선택" 기간 입력 검증에 쓰인다.
export function isValidDateKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.getFullYear() === y && date.getMonth() === m - 1 && date.getDate() === d;
}

// 날짜키의 하루 시작 시각(로컬)을 ISO 문자열로 반환한다. 기간 필터를 [시작, 종료 다음날) 형태의
// 반열린 구간으로 서버/클라이언트 양쪽에서 일관되게 다루기 위한 헬퍼.
export function dateKeyToRangeStartIso(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0).toISOString();
}

// [dateKey, dateKey] 구간을 반열린 구간으로 다루기 위한 종료 경계(다음날 0시, exclusive) ISO 문자열.
export function dateKeyToRangeEndExclusiveIso(dateKey: string): string {
  return dateKeyToRangeStartIso(shiftDateKey(dateKey, 1));
}

// "최근 N일" 프리셋 범위를 [시작일, 종료일](양끝 포함) 날짜키 쌍으로 반환한다(오늘 포함 N일).
export function presetRangeKeys(days: number, today: string = todayDateKey()): [string, string] {
  return [shiftDateKey(today, -(days - 1)), today];
}

// 소요시간(분)을 "N분"/"N시간"/"N시간 M분" 형식으로 포맷한다. 캘린더 일별 뷰(0~1명 타임라인)의
// 예약 카드 소요시간 칩용(outbox/design-calendar-daily-views-2026-08-09.md 3-3절·8절).
export function formatDurationLabel(minutes: number): string {
  if (minutes < 60) return `${minutes}분`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours}시간` : `${hours}시간 ${rest}분`;
}

// 월별 캘린더 뷰(백로그 15번) 전용 헬퍼. 월 키는 "YYYY-MM" 형식.
// outbox/design-calendar-monthly-view-2026-08-09.md 참고.

export function monthKeyFromDateKey(dateKey: string): string {
  return dateKey.slice(0, 7);
}

export function shiftMonthKey(monthKey: string, months: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const date = new Date(y, m - 1 + months, 1);
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}`;
}

export function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  return `${y}년 ${m}월`;
}

export function firstDateKeyOfMonth(monthKey: string): string {
  return `${monthKey}-01`;
}

// 월 그리드 셀 날짜키 배열(월요일 시작, 5~6행 — 그 달 전체를 포함하는 완전한 주 단위로 채운다).
// 이전/다음 달 필러 day도 포함해서 반환한다(7절 성능 설계상 필러 day는 별도 조회하지 않고 dot도
// 그리지 않지만, 그리드 셀 자체는 채워야 하므로 날짜키만 계산).
export function buildMonthGridDateKeys(monthKey: string): string[] {
  const nextMonthFirstDay = firstDateKeyOfMonth(shiftMonthKey(monthKey, 1));
  const gridStart = startOfWeekDateKey(firstDateKeyOfMonth(monthKey));

  const keys: string[] = [];
  let cursor = gridStart;
  while (cursor < nextMonthFirstDay) {
    keys.push(cursor);
    cursor = shiftDateKey(cursor, 1);
  }
  while (keys.length % 7 !== 0) {
    keys.push(cursor);
    cursor = shiftDateKey(cursor, 1);
  }
  return keys;
}

// 두 날짜키 사이의 일수(양 끝 포함)를 반환한다. 관리자 대시보드의 "직접 선택" 기간 길이 제한 검증용.
export function dateKeyRangeLengthDays(startDateKey: string, endDateKey: string): number {
  const [sy, sm, sd] = startDateKey.split('-').map(Number);
  const [ey, em, ed] = endDateKey.split('-').map(Number);
  const start = new Date(sy, sm - 1, sd);
  const end = new Date(ey, em - 1, ed);
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((end.getTime() - start.getTime()) / msPerDay) + 1;
}
