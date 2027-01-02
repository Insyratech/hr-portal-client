/**
 * Client mirror of Backend payroll new-structure (Option A 80/20).
 * Keep formulas in sync with Backend/src/modules/payroll/new-structure.ts
 */

import type { PayrollCompensationParts, PayrollShiftFoodAllowance } from '@/types/api';

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Mirror Backend shift-food-allowance night rate (2.5% of basic per night day). */
const NIGHT_BASIC_FRACTION = 0.025;
const MORNING_PER_DAY = 50;
const EVENING_PER_DAY = 100;

/** Master Other + Morning ₹50 + Evening ₹100 + Night 2.5%×basic×days. */
export function otherWithShiftFood(
  masterOther: number,
  shiftFood: Pick<PayrollShiftFoodAllowance, 'morningDays' | 'eveningDays' | 'nightDays'> | null | undefined,
  basicForNight: number,
): number {
  if (!shiftFood) return roundMoney(Math.max(0, masterOther));
  const nightPerDay = roundMoney(Math.max(0, basicForNight) * NIGHT_BASIC_FRACTION);
  const food = roundMoney(
    shiftFood.morningDays * MORNING_PER_DAY +
      shiftFood.eveningDays * EVENING_PER_DAY +
      shiftFood.nightDays * nightPerDay,
  );
  return roundMoney(Math.max(0, masterOther) + food);
}

type MasterPay = Pick<PayrollCompensationParts, 'basic' | 'da' | 'hra' | 'fuel'>;

export function legacyPackageSalary(c: MasterPay): number {
  return roundMoney(c.basic + c.da + c.hra + c.fuel);
}

/** Mirror Backend isNewStructureMaster. Fuel 0 and HRA/Special derived from Basic. */
export function isNewStructureMaster(c: MasterPay): boolean {
  if (roundMoney(c.fuel) !== 0) return false;
  const { hra, specialAllowance } = deriveAllowancesFromBasic(c.basic);
  return roundMoney(c.hra) === hra && roundMoney(c.da) === specialAllowance;
}

export function newStructureBasic(c: MasterPay): number {
  if (isNewStructureMaster(c)) return roundMoney(Math.max(0, c.basic));
  return splitSalaryPackage(legacyPackageSalary(c)).basic;
}

/** Mirror Backend toLegacyMaster. */
export function toLegacyMaster<T extends PayrollCompensationParts>(master: T): T {
  if (!isNewStructureMaster(master)) return master;
  const oldBasic = roundMoney(roundMoney(Math.max(0, master.basic)) * 1.25);
  const packageSalary = roundMoney(oldBasic * 2);
  const da = roundMoney(oldBasic * 0.4);
  const hra = roundMoney(oldBasic * 0.45);
  const fuel = roundMoney(packageSalary - oldBasic - da - hra);
  return { ...master, basic: oldBasic, da, hra, fuel };
}

/** Values the employee compensation form shows. Incentives stay as saved. */
export function compensationFormFromMaster<T extends MasterPay>(master: T): T {
  const basic = newStructureBasic(master);
  const { hra, specialAllowance } = deriveAllowancesFromBasic(basic);
  return { ...master, basic, hra, da: specialAllowance, fuel: 0 };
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

/** Seed calculate-dialog values from a compensation master (legacy or Basic-keyed). */
export function seedNewRegimeFromLegacy(
  legacy: PayrollCompensationParts,
  workingDays: number,
  shiftFood?: PayrollShiftFoodAllowance | null,
): PayrollCompensationParts & { workingDays: number } {
  const basic = newStructureBasic(legacy);
  const { hra, specialAllowance } = deriveAllowancesFromBasic(basic);
  const masterOther = shiftFood?.masterOther ?? roundMoney(legacy.other + (legacy.shiftAllowance ?? 0));
  return {
    basic,
    da: specialAllowance,
    hra,
    fuel: 0,
    incentives: defaultVariableFromBasic(basic),
    shiftAllowance: 0,
    other: otherWithShiftFood(masterOther, shiftFood, basic),
    professionalTax: legacy.professionalTax,
    tds: 0,
    employeeWelfare: legacy.employeeWelfare,
    kpi: 0,
    otherDeductions: legacy.otherDeductions,
    workingDays,
  };
}

/** When Basic is edited, re-derive HRA, Special, Variable, and Night food in Other. */
export function applyBasicChange<T extends PayrollCompensationParts>(
  row: T,
  basic: number,
  shiftFood?: PayrollShiftFoodAllowance | null,
): T {
  const b = roundMoney(Math.max(0, basic));
  const { hra, specialAllowance } = deriveAllowancesFromBasic(b);
  const masterOther = shiftFood?.masterOther;
  return {
    ...row,
    basic: b,
    hra,
    da: specialAllowance,
    fuel: 0,
    incentives: defaultVariableFromBasic(b),
    kpi: 0,
    shiftAllowance: 0,
    ...(masterOther !== undefined
      ? { other: otherWithShiftFood(masterOther, shiftFood, b) }
      : {}),
  };
}
