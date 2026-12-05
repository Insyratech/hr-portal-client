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

/** Days for slip labels: 8 → "8", 8.5 → "8.5" (never "8."). */
export function formatPayrollDays(value: number): string {
  const n = Math.round(Math.max(0, value) * 100) / 100;
  if (Number.isInteger(n)) return String(n);
  return String(n);
}

/**
 * Fix frozen snapshot labels like `Loss of Pay (8. days)` → `Loss of Pay (8 days)`.
 * Also normalizes `(8.0 days)` / `(8.50 days)`.
 */
export function sanitizePayrollDaysInLabel(label: string): string {
  return label.replace(/\(([-+]?\d+(?:\.\d+)?)(\s*days?)\)/gi, (_match, raw: string, unit: string) => {
    const n = Number(raw);
    if (!Number.isFinite(n)) return `(${raw}${unit})`;
    return `(${formatPayrollDays(n)}${unit})`;
  });
}

/** Canonical new-regime earnings label (older slips may say Bonus / Variable). */
export function normalizeRegimeEarningsLabel(label: string): string {
  const cleaned = sanitizePayrollDaysInLabel(label).trim();
  const key = cleaned.toLowerCase().replace(/\s+/g, ' ');
  if (
    key === 'incentive/variable pay' ||
    key === 'bonus / variable' ||
    key === 'bonus/variable' ||
    key === 'bonus / variable pay' ||
    (key.includes('variable') && (key.includes('bonus') || key.includes('incentive')))
  ) {
    return 'Incentive/Variable Pay';
  }
  return cleaned;
}

export function isRegimeVariableEarningsLabel(label: string): boolean {
  return normalizeRegimeEarningsLabel(label) === 'Incentive/Variable Pay';
}
