import {
  addDays,
  addMonths,
  endOfMonth,
  endOfWeek,
  format,
  isValid,
  parseISO,
  startOfMonth,
  startOfWeek,
} from 'date-fns';

export function todayKey(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

export function dateToKey(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

export function parseDateKey(key: string): Date {
  const parsed = parseISO(key);
  return isValid(parsed) ? parsed : new Date();
}

export function shiftDateKey(key: string, days: number): string {
  return dateToKey(addDays(parseDateKey(key), days));
}

export function shiftMonthKey(key: string, months: number): string {
  return dateToKey(addMonths(parseDateKey(key), months));
}

export function formatLongDate(key: string): string {
  return format(parseDateKey(key), 'MMMM d, yyyy');
}

export function formatWeekday(key: string): string {
  return format(parseDateKey(key), 'EEEE');
}

export function formatMonthYear(key: string): string {
  return format(parseDateKey(key), 'MMMM yyyy');
}

export function getMonthGrid(anchorKey: string): string[] {
  const anchor = parseDateKey(anchorKey);
  const start = startOfWeek(startOfMonth(anchor), { weekStartsOn: 0 });
  const end = endOfWeek(endOfMonth(anchor), { weekStartsOn: 0 });
  const days: string[] = [];
  let cursor = start;
  while (cursor <= end) {
    days.push(dateToKey(cursor));
    cursor = addDays(cursor, 1);
  }
  return days;
}

export function timeToMinutes(time: string): number {
  const [hStr, mStr] = time.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return Math.max(0, Math.min(1440, h * 60 + m));
}

export function minutesToTime(minutes: number): string {
  const clamped = Math.max(0, Math.min(1440, Math.round(minutes)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  if (h === 24) return '23:59';
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatTime12h(time: string): string {
  const total = timeToMinutes(time);
  const h = Math.floor(total / 60);
  const m = total % 60;
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
}

export function getDurationMinutes(startTime: string, endTime: string): number {
  return Math.max(0, timeToMinutes(endTime) - timeToMinutes(startTime));
}

export function formatDuration(minutes: number): string {
  if (minutes <= 0) return '0m';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().slice(0, 10);
  }
  return `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}
