/** First leave date that uses the 2027 quarterly CL/SL/UL periods. */
const NEW_LEAVE_POLICY_START = '2027-01-01';

export function leaveAllocationPeriod(code: string, isoDate: string): string {
  if (isoDate < NEW_LEAVE_POLICY_START) return isoDate.slice(0, 4);
  const normalized = code.trim().toUpperCase();
  if (normalized === 'CL' || normalized === 'SL' || normalized === 'UL') {
    const month = Number(isoDate.slice(5, 7));
    const quarter = month <= 3 ? 1 : month <= 6 ? 2 : month <= 9 ? 3 : 4;
    return `${isoDate.slice(0, 4)}-Q${quarter}`;
  }
  if (normalized === 'ML') return isoDate.slice(0, 7);
  return isoDate.slice(0, 4);
}

export function quarterPeriodIndex(isoDate: string): 0 | 1 | 2 | 3 {
  const month = Number(isoDate.slice(5, 7));
  if (month <= 3) return 0;
  if (month <= 6) return 1;
  if (month <= 9) return 2;
  return 3;
}
