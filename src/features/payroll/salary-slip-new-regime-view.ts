import { sanitizePayrollDaysInLabel } from '@/features/payroll/format';
import type { PayslipPlaygroundPreview, SalarySlip } from '@/types/api';

/** Map a published new-regime slip into the shared portrait renderer shape. */
export function salarySlipToNewRegimePreview(slip: SalarySlip): PayslipPlaygroundPreview {
  const snap = slip.regimeSnapshot;
  if (!snap) {
    throw new Error('Missing new-regime snapshot on salary slip.');
  }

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
    earnings: snap.earnings.map((row) => ({ ...row, label: sanitizePayrollDaysInLabel(row.label) })),
    deductions: snap.deductions.map((row) => ({
      ...row,
      label: sanitizePayrollDaysInLabel(row.label),
    })),
    gross: slip.gross,
    grossYtd: snap.grossYtd,
    dailyRate: slip.dailyRate,
    nonWorkingAmount: slip.nonWorkingAmount,
    lopAmount: slip.lopAmount,
    net: slip.net,
    netInWords: snap.netInWords,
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
