import type { PayrollCompensationParts, PayrollShiftFoodAllowance } from '@/types/api';
import { otherWithShiftFood, seedNewRegimeFromLegacy, toLegacyMaster } from '@/features/payroll/new-structure';

export const PAYROLL_FIXED_EARNINGS = [
  { key: 'basic', label: 'Basic' },
  { key: 'da', label: 'DA' },
  { key: 'hra', label: 'HRA' },
  { key: 'fuel', label: 'Fuel' },
] as const satisfies ReadonlyArray<{ key: keyof PayrollCompensationParts; label: string }>;

export const PAYROLL_VARIABLE_EARNINGS = [
  { key: 'incentives', label: 'Incentives' },
  { key: 'shiftAllowance', label: 'Shift allowance' },
  { key: 'other', label: 'Other earnings' },
] as const satisfies ReadonlyArray<{ key: keyof PayrollCompensationParts; label: string }>;

export const PAYROLL_VARIABLE_DEDUCTIONS = [
  { key: 'professionalTax', label: 'Professional tax' },
  { key: 'tds', label: 'TDS' },
  { key: 'employeeWelfare', label: 'Employee welfare' },
  { key: 'kpi', label: 'KPI' },
  { key: 'otherDeductions', label: 'Other deductions' },
] as const satisfies ReadonlyArray<{ key: keyof PayrollCompensationParts; label: string }>;

export const PAYROLL_EDITABLE_FIELDS = [
  ...PAYROLL_FIXED_EARNINGS,
  ...PAYROLL_VARIABLE_EARNINGS,
  ...PAYROLL_VARIABLE_DEDUCTIONS,
] as const;

/** New-regime calculate inputs (HRA/Special derived; TDS auto; PF=0; KPI removed). */
export const NEW_REGIME_EDITABLE_FIELDS = [
  { key: 'basic', label: 'Basic' },
  { key: 'other', label: 'Other allowance' },
  { key: 'incentives', label: 'Incentive/Variable Pay' },
  { key: 'professionalTax', label: 'Professional tax' },
  { key: 'employeeWelfare', label: 'Employee welfare' },
  { key: 'otherDeductions', label: 'Other deductions' },
] as const satisfies ReadonlyArray<{ key: keyof PayrollCompensationParts; label: string }>;

export type PayrollEditableKey = (typeof PAYROLL_EDITABLE_FIELDS)[number]['key'];

export type PayrollEditableValues = Pick<PayrollCompensationParts, PayrollEditableKey> & {
  workingDays: number;
};

export function editableFromCompensation(
  compensation: PayrollCompensationParts,
  workingDays: number,
  shiftFood?: PayrollShiftFoodAllowance | null,
): PayrollEditableValues {
  const masterOther = shiftFood?.masterOther ?? compensation.other;
  return {
    basic: compensation.basic,
    da: compensation.da,
    hra: compensation.hra,
    fuel: compensation.fuel,
    incentives: compensation.incentives,
    shiftAllowance: 0,
    other: otherWithShiftFood(masterOther, shiftFood, compensation.basic),
    professionalTax: compensation.professionalTax,
    tds: compensation.tds,
    employeeWelfare: compensation.employeeWelfare,
    kpi: compensation.kpi,
    otherDeductions: compensation.otherDeductions,
    workingDays,
  };
}

export function editableFromCompensationForFormat(
  compensation: PayrollCompensationParts,
  workingDays: number,
  slipFormat: 'legacy' | 'new_regime',
  shiftFood?: PayrollShiftFoodAllowance | null,
): PayrollEditableValues {
  if (slipFormat === 'new_regime') {
    return seedNewRegimeFromLegacy(compensation, workingDays, shiftFood);
  }
  return editableFromCompensation(toLegacyMaster(compensation), workingDays, shiftFood);
}

export function toNumber(value: string): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}
