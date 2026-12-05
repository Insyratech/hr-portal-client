import { amountInWordsInr } from '@/features/payroll/amount-in-words';
import {
  isRegimeVariableEarningsLabel,
  normalizeRegimeEarningsLabel,
  sanitizePayrollDaysInLabel,
} from '@/features/payroll/format';
import type { PayslipPlaygroundLine, PayslipPlaygroundPreview, SalarySlip } from '@/types/api';

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

function syncLineAmount(line: PayslipPlaygroundLine, amount: number): PayslipPlaygroundLine {
  const next = roundMoney(amount);
  const prev = roundMoney(line.amount);
  if (prev === next) {
    return { ...line, label: normalizeRegimeEarningsLabel(line.label) };
  }
  return {
    label: normalizeRegimeEarningsLabel(line.label),
    amount: next,
    ytd: roundMoney(line.ytd - prev + next),
  };
}

function formatDaysToken(value: number): string {
  const rounded = roundMoney(value);
  return Number.isInteger(rounded) ? String(rounded) : String(rounded);
}

/**
 * Align frozen snapshot earnings with live slip columns and canonicalize labels.
 * Net-in-words is always derived from slip.net so it cannot drift after SQL edits.
 */
export function syncNewRegimeEarningsFromSlip(
  slip: SalarySlip,
  earnings: PayslipPlaygroundLine[],
): PayslipPlaygroundLine[] {
  const special = roundMoney(slip.da + slip.fuel);
  return earnings.map((row) => {
    const label = normalizeRegimeEarningsLabel(row.label);
    if (label === 'Basic') return syncLineAmount({ ...row, label }, slip.basic);
    if (label === 'HRA') return syncLineAmount({ ...row, label }, slip.hra);
    if (label === 'Special Allowance') return syncLineAmount({ ...row, label }, special);
    if (label === 'Other Allowance') return syncLineAmount({ ...row, label }, slip.other);
    if (isRegimeVariableEarningsLabel(row.label)) {
      return syncLineAmount({ ...row, label: 'Incentive/Variable Pay' }, slip.incentives);
    }
    return { ...row, label: sanitizePayrollDaysInLabel(row.label) };
  });
}

export function syncNewRegimeDeductionsFromSlip(
  slip: SalarySlip,
  deductions: PayslipPlaygroundLine[],
): PayslipPlaygroundLine[] {
  return deductions.map((row) => {
    const label = sanitizePayrollDaysInLabel(row.label);
    if (/^loss of pay/i.test(label)) {
      return syncLineAmount(
        { ...row, label: `Loss of Pay (${formatDaysToken(slip.lopDays)} days)` },
        slip.lopAmount,
      );
    }
    if (/^professional tax$/i.test(label)) {
      return syncLineAmount({ ...row, label: 'Professional tax' }, slip.professionalTax);
    }
    if (/^income tax \(tds\)$/i.test(label)) {
      return syncLineAmount({ ...row, label: 'Income Tax (TDS)' }, slip.tds);
    }
    if (/^employee welfare$/i.test(label)) {
      return syncLineAmount({ ...row, label: 'Employee welfare' }, slip.employeeWelfare);
    }
    if (/^other deductions$/i.test(label)) {
      return syncLineAmount({ ...row, label: 'Other Deductions' }, slip.otherDeductions);
    }
    if (/^non-working days/i.test(label)) {
      return syncLineAmount({ ...row, label }, slip.nonWorkingAmount);
    }
    return { ...row, label };
  });
}

/** Map a published new-regime slip into the shared portrait renderer shape. */
export function salarySlipToNewRegimePreview(slip: SalarySlip): PayslipPlaygroundPreview {
  const snap = slip.regimeSnapshot;
  if (!snap) {
    throw new Error('Missing new-regime snapshot on salary slip.');
  }

  const snapMonthGross = roundMoney(snap.earnings.reduce((sum, row) => sum + Number(row.amount ?? 0), 0));
  const earnings = syncNewRegimeEarningsFromSlip(slip, snap.earnings);
  const deductions = syncNewRegimeDeductionsFromSlip(slip, snap.deductions);

  return {
    period: slip.period,
    monthLabel: slip.monthLabel,
    financialYear: snap.financialYear,
    taxRegime: 'new',
    ephemeral: false,
    documentTitle: 'Salary slip',
    employee: {
      id: slip.employeeId,
      employeeCode: slip.employeeCode,
      fullName: slip.employeeName,
      designationName: slip.designationName,
      departmentName: slip.departmentName,
      joiningDate: slip.joiningDate,
    },
    company: {
      name: slip.companyName,
      address: slip.companyAddress,
      logoPath: slip.companyLogoPath,
      logoUrl: slip.companyLogoUrl,
    },
    payment: {
      pan: slip.panMasked,
      bankAccountNumber: slip.bankAccountMasked,
      bankName: slip.bankNameMasked,
      ifsc: slip.ifscMasked,
    },
    attendance: snap.attendance,
    earnings,
    deductions,
    gross: slip.gross,
    grossYtd: roundMoney(Number(snap.grossYtd ?? 0) - snapMonthGross + slip.gross),
    dailyRate: slip.dailyRate,
    nonWorkingAmount: slip.nonWorkingAmount,
    lopAmount: slip.lopAmount,
    net: slip.net,
    netInWords: amountInWordsInr(slip.net),
    tdsSource: snap.tdsSource,
    tds: slip.tds,
    leave: snap.leave,
    ytd: snap.ytd,
    tax: {
      ...snap.tax,
      slabRows: [],
    },
  };
}
