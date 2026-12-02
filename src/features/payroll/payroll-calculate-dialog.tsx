'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { PageLoading } from '@/components/ui/page-loading';
import { StatusMessage } from '@/components/ui/status-message';
import { useToast } from '@/hooks/use-toast';
import { apiErrorMessage } from '@/lib/api-error';
import {
  editableFromCompensation,
  PAYROLL_EDITABLE_FIELDS,
  toNumber,
  type PayrollEditableKey,
  type PayrollEditableValues,
} from '@/features/payroll/compensation-fields';
import type { PayrollPreviewEmployee, SalarySlipFormat } from '@/types/api';
import { useCalculatePayrollMutation, useGetPayrollPreviewQuery } from '@/store/api/api';

type DraftRow = PayrollEditableValues;

function initDraft(employees: PayrollPreviewEmployee[], calendarDays: number): Record<string, DraftRow> {
  const next: Record<string, DraftRow> = {};
  for (const employee of employees) {
    if (!employee.compensation) continue;
    const suggested =
      employee.suggestedWorkingDays > 0 ? employee.suggestedWorkingDays : calendarDays;
    next[employee.employeeId] = editableFromCompensation(
      employee.compensation,
      Math.min(suggested, calendarDays),
    );
  }
  return next;
}

export function PayrollCalculateDialog({
  importId,
  runHref,
  open,
  onOpenChange,
}: {
  importId: string | null;
  runHref: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const toast = useToast();
  const { data, isLoading, isError, error, refetch } = useGetPayrollPreviewQuery(importId ?? '', {
    skip: !open || !importId,
  });
  const [calculate, { isLoading: calculating }] = useCalculatePayrollMutation();
  const [draft, setDraft] = useState<Record<string, DraftRow>>({});
  const [slipFormat, setSlipFormat] = useState<SalarySlipFormat>('new_regime');

  const preview = data?.data;
  const readyCount = useMemo(() => (preview?.employees ?? []).filter((row) => row.ready).length, [preview]);

  useEffect(() => {
    if (!preview) return;
    setDraft(initDraft(preview.employees, preview.calendarDays));
    setSlipFormat('new_regime');
  }, [preview]);

  function setMoneyField(employeeId: string, key: PayrollEditableKey, value: string) {
    setDraft((current) => ({
      ...current,
      [employeeId]: {
        ...current[employeeId],
        [key]: toNumber(value),
      },
    }));
  }

  function setWorkingDays(employeeId: string, value: string, calendarDays: number) {
    const parsed = toNumber(value);
    const workingDays = Math.min(Math.max(0, parsed), calendarDays);
    setDraft((current) => ({
      ...current,
      [employeeId]: {
        ...current[employeeId],
        workingDays,
      },
    }));
  }

  async function onCalculate() {
    if (!importId || !preview) return;
    for (const row of preview.employees.filter((employee) => employee.ready)) {
      const values = draft[row.employeeId];
      if (!values) {
        toast.error(`Missing compensation values for ${row.fullName}.`);
        return;
      }
      if (values.workingDays < 0 || values.workingDays > preview.calendarDays) {
        toast.error(
          `Working days for ${row.fullName} must be between 0 and ${preview.calendarDays}.`,
        );
        return;
      }
    }
    const adjustments = preview.employees
      .filter((row) => row.ready)
      .map((row) => ({
        employeeId: row.employeeId,
        ...draft[row.employeeId],
      }));
    try {
      const result = await calculate({ importId, slipFormat, adjustments }).unwrap();
      toast.success(
        slipFormat === 'new_regime'
          ? 'Payroll calculated with new-regime slips. Review before publishing.'
          : 'Payroll calculated with legacy slips. Review before publishing.',
      );
      onOpenChange(false);
      router.push(`${runHref}/${result.data.run.id}`);
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to calculate payroll.'));
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !calculating && onOpenChange(next)}>
      <DialogContent className="max-h-[90vh] max-w-6xl overflow-y-auto">
        <DialogTitle>Review compensation before calculating</DialogTitle>
        <DialogDescription>
          {preview
            ? `${preview.monthLabel} · ${preview.calendarDays} calendar days. Enter working days and amounts for this run. Pay = (monthly gross ÷ ${preview.calendarDays}) × working days, then minus deductions and LOP.`
            : 'Load employee compensation for this confirmed month.'}
        </DialogDescription>

        {isLoading ? <PageLoading compact message="Loading compensation…" /> : null}
        {isError ? (
          <div className="mt-4 space-y-3">
            <StatusMessage tone="danger">
              {apiErrorMessage(error, 'Unable to load compensation preview.')}
            </StatusMessage>
            <Button type="button" variant="outline" size="sm" onClick={() => void refetch()}>
              Retry
            </Button>
          </div>
        ) : null}

        {preview && !isLoading ? (
          <div className="mt-6 space-y-4">
            <fieldset className="rounded border border-border p-3">
              <legend className="px-1 text-sm font-medium">Salary slip format</legend>
              <p className="mb-3 text-xs text-muted">
                Choose the layout for this run. Past published slips keep their original format.
              </p>
              <div className="flex flex-col gap-2 text-sm">
                <label className="flex items-start gap-2">
                  <input
                    type="radio"
                    name="slipFormat"
                    className="mt-1"
                    checked={slipFormat === 'new_regime'}
                    disabled={calculating}
                    onChange={() => setSlipFormat('new_regime')}
                  />
                  <span>
                    <span className="font-medium">New regime (recommended)</span>
                    <span className="mt-0.5 block text-xs text-muted">
                      Portrait slip with YTD, leave balances, and new-regime tax section. TDS stays
                      manual (usually ₹0 under rebate).
                    </span>
                  </span>
                </label>
                <label className="flex items-start gap-2">
                  <input
                    type="radio"
                    name="slipFormat"
                    className="mt-1"
                    checked={slipFormat === 'legacy'}
                    disabled={calculating}
                    onChange={() => setSlipFormat('legacy')}
                  />
                  <span>
                    <span className="font-medium">Legacy</span>
                    <span className="mt-0.5 block text-xs text-muted">
                      Previous landscape salary slip (same as earlier months).
                    </span>
                  </span>
                </label>
              </div>
            </fieldset>

            {readyCount === 0 ? (
              <p className="text-sm text-muted">No employees are ready for payroll. Add compensation on employee profiles first.</p>
            ) : (
              <div className="overflow-x-auto rounded border border-border">
                <table className="min-w-full text-left text-xs">
                  <thead className="bg-surface text-muted">
                    <tr>
                      <th className="px-3 py-2 font-medium">Employee</th>
                      <th className="px-3 py-2 font-medium">LOP</th>
                      <th className="px-3 py-2 font-medium">Working days</th>
                      {PAYROLL_EDITABLE_FIELDS.map((field) => (
                        <th key={field.key} className="px-3 py-2 font-medium">
                          {field.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {preview.employees.map((employee) => {
                      const values = draft[employee.employeeId];
                      return (
                        <tr key={employee.employeeId} className="border-t border-border">
                          <td className="px-3 py-2 align-top">
                            <div className="font-medium text-foreground">{employee.fullName}</div>
                            <div className="text-muted">{employee.employeeCode}</div>
                            {!employee.ready ? (
                              <div className="mt-1 text-[11px] text-muted">{employee.skipReason}</div>
                            ) : null}
                          </td>
                          <td className="px-3 py-2 align-top text-muted">{employee.lopDays}</td>
                          <td className="px-3 py-2 align-top">
                            {employee.ready && values ? (
                              <Input
                                type="number"
                                min={0}
                                max={preview.calendarDays}
                                step="1"
                                className="h-8 w-20 px-2 text-xs"
                                value={values.workingDays}
                                disabled={calculating}
                                onChange={(event) =>
                                  setWorkingDays(employee.employeeId, event.target.value, preview.calendarDays)
                                }
                              />
                            ) : (
                              <span className="text-muted">—</span>
                            )}
                          </td>
                          {PAYROLL_EDITABLE_FIELDS.map((field) => (
                            <td key={field.key} className="px-3 py-2 align-top">
                              {employee.ready && values ? (
                                <Input
                                  type="number"
                                  min={0}
                                  step="0.01"
                                  className="h-8 w-24 px-2 text-xs"
                                  value={values[field.key]}
                                  disabled={calculating}
                                  onChange={(event) =>
                                    setMoneyField(employee.employeeId, field.key, event.target.value)
                                  }
                                />
                              ) : (
                                <span className="text-muted">—</span>
                              )}
                            </td>
                          ))}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            <div className="flex flex-wrap justify-end gap-3">
              <Button type="button" variant="outline" disabled={calculating} onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button
                type="button"
                loading={calculating}
                disabled={calculating || readyCount === 0}
                onClick={() => void onCalculate()}
              >
                {calculating ? 'Calculating payroll' : 'Calculate payroll'}
              </Button>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
