import {
  downloadPayslipPlaygroundPdf,
  printPayslipPlayground,
} from '@/features/payroll/playground-print';
import { SalarySlipDocument } from '@/features/payroll/salary-slip-document';
import { SalarySlipNewRegimeDocument } from '@/features/payroll/salary-slip-new-regime-document';
import { salarySlipToNewRegimePreview } from '@/features/payroll/salary-slip-new-regime-view';
import { downloadSalarySlipPdf, printSalarySlip } from '@/features/payroll/salary-slip-print';
import type { SalarySlip } from '@/types/api';
import type { ComponentType } from 'react';

export function isNewRegimeSalarySlip(slip: SalarySlip): boolean {
  return slip.slipFormat === 'new_regime' && Boolean(slip.regimeSnapshot);
}

export function salarySlipDocumentComponent(
  slip: SalarySlip,
): ComponentType<{ slip: SalarySlip }> {
  return isNewRegimeSalarySlip(slip) ? SalarySlipNewRegimeDocument : SalarySlipDocument;
}

export function printAnySalarySlip(slip: SalarySlip): boolean {
  if (isNewRegimeSalarySlip(slip)) {
    return printPayslipPlayground(salarySlipToNewRegimePreview(slip));
  }
  return printSalarySlip(slip);
}

export async function downloadAnySalarySlipPdf(slip: SalarySlip): Promise<void> {
  if (isNewRegimeSalarySlip(slip)) {
    await downloadPayslipPlaygroundPdf(salarySlipToNewRegimePreview(slip));
    return;
  }
  await downloadSalarySlipPdf(slip);
}
