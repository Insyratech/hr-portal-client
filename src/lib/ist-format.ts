/** Company clocks use Asia/Kolkata (IST). */
export const PORTAL_TIMEZONE = 'Asia/Kolkata';

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

function parseInstant(value: string | null | undefined): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatInstant(
  value: string | null | undefined,
  options: Intl.DateTimeFormatOptions,
  fallback = '—',
): string {
  const date = parseInstant(value);
  if (!date) return value?.trim() ? value : fallback;
  return new Intl.DateTimeFormat('en-IN', { ...options, timeZone: PORTAL_TIMEZONE }).format(date);
}

/** Date and time in IST, e.g. 28 Dec 2026, 1:00 pm IST. */
export function formatIstDateTime(value: string | null | undefined, fallback = '—'): string {
  const formatted = formatInstant(
    value,
    { dateStyle: 'medium', timeStyle: 'short' },
    fallback,
  );
  if (!formatted || formatted === fallback || formatted === value) return formatted;
  return `${formatted} IST`;
}

/** Calendar date in IST for a timestamp, or the stored YYYY-MM-DD date. */
export function formatIstDate(value: string | null | undefined, fallback = '—'): string {
  if (!value) return fallback;
  const trimmed = value.trim();
  if (DATE_ONLY.test(trimmed)) {
    return formatInstant(`${trimmed}T00:00:00+05:30`, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }
  return formatInstant(trimmed, { day: 'numeric', month: 'short', year: 'numeric' }, fallback);
}

/** 24-hour clock in IST, e.g. 13:00. */
export function formatIstClock(value: string | null | undefined): string | null {
  const date = parseInstant(value);
  if (!date) return null;
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: PORTAL_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(date);
}

/** Today's calendar date in IST as YYYY-MM-DD. */
export function todayInIst(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: PORTAL_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

/** Current calendar month in IST as YYYY-MM. */
export function monthInIst(now = new Date()): string {
  return todayInIst(now).slice(0, 7);
}

/** Current calendar year in IST. */
export function yearInIst(now = new Date()): number {
  return Number(todayInIst(now).slice(0, 4));
}

/** IST calendar parts for an instant. */
export function istCalendarParts(now = new Date()): { year: number; month: number; day: number } {
  const [year, month, day] = todayInIst(now).split('-').map(Number);
  return { year: year ?? 0, month: month ?? 0, day: day ?? 0 };
}

/** UTC midnight for the IST calendar date of an instant, for date arithmetic. */
export function istTodayUtcDate(now = new Date()): Date {
  const { year, month, day } = istCalendarParts(now);
  return new Date(Date.UTC(year, month - 1, day));
}
