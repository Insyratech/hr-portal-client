/** First leave date that uses the 2027 four-month CL/SL/UL periods. */
const NEW_LEAVE_POLICY_START = '2027-01-01';

export function leaveAllocationPeriod(code: string, isoDate: string): string {
  if (isoDate < NEW_LEAVE_POLICY_START) return isoDate.slice(0, 4);
  const normalized = code.trim().toUpperCase();
  if (normalized === 'CL' || normalized === 'SL' || normalized === 'UL') {
    const month = Number(isoDate.slice(5, 7));
    const period = month <= 4 ? 1 : month <= 8 ? 2 : 3;
    return `${isoDate.slice(0, 4)}-Q${period}`;
  }
  if (normalized === 'ML') return isoDate.slice(0, 7);
  return isoDate.slice(0, 4);
}

export function fourMonthPeriodIndex(isoDate: string): 0 | 1 | 2 {
  const month = Number(isoDate.slice(5, 7));
  if (month <= 4) return 0;
  if (month <= 8) return 1;
  return 2;
}
