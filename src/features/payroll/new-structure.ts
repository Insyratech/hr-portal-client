/**
 * Client mirror of Backend payroll new-structure (Option A 80/20).
 * Keep formulas in sync with Backend/src/modules/payroll/new-structure.ts
 */

import type { PayrollCompensationParts } from '@/types/api';

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

export function legacyPackageSalary(c: Pick<PayrollCompensationParts, 'basic' | 'da' | 'hra' | 'fuel'>): number {
  return roundMoney(c.basic + c.da + c.hra + c.fuel);
}

export function deriveAllowancesFromBasic(basic: number): { hra: number; specialAllowance: number } {
  const b = roundMoney(Math.max(0, basic));
  const hra = roundMoney(b * 0.5);
  const specialAllowance = roundMoney(b * 2 - b - hra);
  return { hra, specialAllowance };
}

export function defaultVariableFromBasic(basic: number): number {
  return roundMoney(Math.max(0, basic) * 0.5);
}

export function splitSalaryPackage(salary: number): {
  salary: number;
  fixedPay: number;
  basic: number;
  hra: number;
  specialAllowance: number;
  variable: number;
} {
  const s = roundMoney(Math.max(0, salary));
  const fixedPay = roundMoney(s * 0.8);
  const variable = roundMoney(s - fixedPay);
  const basic = roundMoney(fixedPay * 0.5);
  const hra = roundMoney(basic * 0.5);
  const specialAllowance = roundMoney(fixedPay - basic - hra);
  return { salary: s, fixedPay, basic, hra, specialAllowance, variable };
}

/** Seed calculate-dialog values from a legacy compensation master. */
export function seedNewRegimeFromLegacy(
  legacy: PayrollCompensationParts,
  workingDays: number,
): PayrollCompensationParts & { workingDays: number } {
  const split = splitSalaryPackage(legacyPackageSalary(legacy));
  return {
    basic: split.basic,
    da: split.specialAllowance,
    hra: split.hra,
    fuel: 0,
    incentives: split.variable,
    shiftAllowance: 0,
    other: roundMoney(legacy.other + (legacy.shiftAllowance ?? 0)),
    professionalTax: legacy.professionalTax,
    tds: 0,
    employeeWelfare: legacy.employeeWelfare,
    kpi: 0,
    otherDeductions: legacy.otherDeductions,
    workingDays,
  };
}

/** When Basic is edited, re-derive HRA, Special, and default Variable. */
export function applyBasicChange<T extends PayrollCompensationParts>(row: T, basic: number): T {
  const b = roundMoney(Math.max(0, basic));
  const { hra, specialAllowance } = deriveAllowancesFromBasic(b);
  return {
    ...row,
    basic: b,
    hra,
    da: specialAllowance,
    fuel: 0,
    incentives: defaultVariableFromBasic(b),
    kpi: 0,
    shiftAllowance: 0,
  };
}
