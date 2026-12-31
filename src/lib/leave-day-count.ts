/** Mirrors Backend leave day-count for apply-form quantity checks — keep in sync. */

const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'] as const;

export type WeekPattern = 'SUNDAY_OFF' | 'WEEKEND_OFF' | 'SECOND_FOURTH_SATURDAY';

export type WorkWeekHistoryRow = {
  pattern: WeekPattern;
  effectiveFrom: string;
  effectiveTo: string | null;
};

function parseIsoDate(value: string): Date {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

function formatIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function addUtcDays(date: Date, days: number): Date {
  const next = new Date(date.getTime());
  next.setUTCDate(next.getUTCDate() + days);
  return next;
}

function weekdayCode(date: Date): string {
  return WEEKDAYS[date.getUTCDay()];
}

function saturdayOrdinalInMonth(isoDate: string): number {
  return Math.ceil(parseIsoDate(isoDate).getUTCDate() / 7);
}

function isWeekOffByPattern(isoDate: string, pattern: WeekPattern): boolean {
  const code = weekdayCode(parseIsoDate(isoDate));
  if (pattern === 'SUNDAY_OFF') return code === 'SUN';
  if (pattern === 'WEEKEND_OFF') return code === 'SAT' || code === 'SUN';
  if (code === 'SUN') return true;
  if (code === 'SAT') {
    const ordinal = saturdayOrdinalInMonth(isoDate);
    return ordinal === 2 || ordinal === 4;
  }
  return false;
}

export function patternOnDate(rows: WorkWeekHistoryRow[], isoDate: string): WeekPattern | null {
  const current = rows
    .filter(
      (row) =>
        row.effectiveFrom <= isoDate && (!row.effectiveTo || row.effectiveTo >= isoDate),
    )
    .sort((a, b) => (a.effectiveFrom < b.effectiveFrom ? 1 : -1))[0];
  return current?.pattern ?? null;
}

function isWorkingDate(
  isoDate: string,
  workingDays: string[],
  holidayDates: string[],
  weekPattern?: WeekPattern | null,
): boolean {
  if (holidayDates.includes(isoDate)) return false;
  if (weekPattern) return !isWeekOffByPattern(isoDate, weekPattern);
  return workingDays.includes(weekdayCode(parseIsoDate(isoDate)));
}

function eachIsoDate(startDate: string, endDate: string): string[] {
  const dates: string[] = [];
  let cursor = parseIsoDate(startDate);
  const end = parseIsoDate(endDate);
  while (cursor.getTime() <= end.getTime()) {
    dates.push(formatIsoDate(cursor));
    cursor = addUtcDays(cursor, 1);
  }
  return dates;
}

/** Working-day quantity for one leave application (half day = 0.5). */
export function countLeaveQuantity(input: {
  startDate: string;
  endDate: string;
  duration: 'full' | 'half';
  workingDays: string[];
  holidayDates: string[];
  weekPatternForDate?: (isoDate: string) => WeekPattern | null;
  sandwich?: boolean;
}): number {
  const working = (isoDate: string) =>
    isWorkingDate(
      isoDate,
      input.workingDays,
      input.holidayDates,
      input.weekPatternForDate ? input.weekPatternForDate(isoDate) : null,
    );
  if (input.duration === 'half') {
    return working(input.startDate) ? 0.5 : 0;
  }
  const dates = eachIsoDate(input.startDate, input.endDate);
  const workingFlags = dates.map((isoDate) => working(isoDate));
  let quantity = 0;
  for (let index = 0; index < dates.length; index += 1) {
    if (workingFlags[index]) {
      quantity += 1;
      continue;
    }
    if (!input.sandwich) continue;
    const hasWorkingBefore = workingFlags.slice(0, index).some(Boolean);
    const hasWorkingAfter = workingFlags.slice(index + 1).some(Boolean);
    if (hasWorkingBefore && hasWorkingAfter) quantity += 1;
  }
  return quantity;
}

export function maxConsecutiveDaysExceededMessage(maxDays: number, leaveCode?: string): string {
  if (String(leaveCode ?? '').toUpperCase() === 'CL') {
    return `Casual Leave allows at most ${maxDays} working day(s) in one request. For a longer absence, apply up to ${maxDays} day(s) as CL and the rest as unpaid or another leave type.`;
  }
  return `Maximum consecutive leave is ${maxDays} working day(s).`;
}
