export function formatInr(value: number): string {
  const amount = value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `₹${amount}`;
}

/** Display FY label: `2026-27` → `2026-2027`. */
export function formatFinancialYearLong(fy: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(fy.trim());
  if (!match) return fy;
  return `${match[1]}-20${match[2]}`;
}
