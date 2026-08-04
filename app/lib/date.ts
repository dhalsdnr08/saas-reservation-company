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
