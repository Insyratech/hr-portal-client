'use client';

import type { ChangeEvent, FormEvent } from 'react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Meta } from '@/components/layout/meta';
import { PageLoading } from '@/components/ui/page-loading';
import { useToast } from '@/hooks/use-toast';
import { apiErrorMessage } from '@/lib/api-error';
import { todayInIst } from '@/lib/ist-format';
import {
  compensationFormFromMaster,
  deriveAllowancesFromBasic,
  isNewStructureMaster,
} from '@/features/payroll/new-structure';
import type { Compensation } from '@/types/api';
import {
  useGetEmployeePayrollQuery,
  useSaveEmployeeCompensationMutation,
  useSaveEmployeePaymentMutation,
} from '@/store/api/api';

const EARNINGS = [
  { key: 'basic', label: 'Basic', name: 'basic' },
  { key: 'incentives', label: 'Incentives', name: 'incentives' },
  { key: 'other', label: 'Other earnings', name: 'other' },
] as const;

const DEDUCTIONS = [
  { key: 'professionalTax', label: 'Professional tax', name: 'professionalTax' },
  { key: 'tds', label: 'TDS', name: 'tds' },
  { key: 'employeeWelfare', label: 'Employee welfare', name: 'employeeWelfare' },
  { key: 'kpi', label: 'KPI', name: 'kpi' },
  { key: 'otherDeductions', label: 'Other deductions', name: 'otherDeductions' },
] as const;

function money(form: FormData, name: string): number {
  return Number(form.get(name) || 0);
}

function amount(value: number): string {
  return value.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function formValues(row: Compensation | null | undefined): Compensation | null {
  return row ? compensationFormFromMaster(row) : null;
}

export function EmployeePayrollPanel({
  employeeId,
  joiningDate,
  canManage,
}: {
  employeeId: string;
  joiningDate: string;
  canManage: boolean;
}) {
  const toast = useToast();
  const { data, isLoading, isError } = useGetEmployeePayrollQuery(employeeId);
  const [saveCompensation, { isLoading: savingPay }] = useSaveEmployeeCompensationMutation();
  const [savePayment, { isLoading: savingBank }] = useSaveEmployeePaymentMutation();
  const current = formValues(data?.data.current);
  const stored = data?.data.current;
  const payment = data?.data.payment;
  const [effectiveFrom, setEffectiveFrom] = useState(joiningDate.slice(0, 10));
  const [basic, setBasic] = useState('');

  useEffect(() => {
    if (!stored?.effectiveFrom) {
      setEffectiveFrom(joiningDate.slice(0, 10));
      setBasic('');
      return;
    }
    const today = todayInIst();
    const keepHistory = !isNewStructureMaster(stored) && stored.effectiveFrom.slice(0, 10) < today;
    setEffectiveFrom(keepHistory ? today : stored.effectiveFrom.slice(0, 10));
    setBasic(String(compensationFormFromMaster(stored).basic));
  }, [stored, joiningDate]);

  const derived = deriveAllowancesFromBasic(Number(basic) || 0);

  async function onSavePay(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const savedBasic = money(form, 'basic');
    const allowances = deriveAllowancesFromBasic(savedBasic);
    try {
      await saveCompensation({
        id: employeeId,
        body: {
          basic: savedBasic,
          da: allowances.specialAllowance,
          hra: allowances.hra,
          fuel: 0,
          incentives: money(form, 'incentives'),
          other: money(form, 'other'),
          professionalTax: money(form, 'professionalTax'),
          tds: money(form, 'tds'),
          employeeWelfare: money(form, 'employeeWelfare'),
          kpi: money(form, 'kpi'),
          otherDeductions: money(form, 'otherDeductions'),
          effectiveFrom: String(form.get('effectiveFrom') ?? ''),
        },
      }).unwrap();
      toast.success('Compensation saved.');
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to save compensation.'));
    }
  }

  async function onSaveBank(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    try {
      await savePayment({
        id: employeeId,
        body: {
          pan: String(form.get('pan') ?? ''),
          bankAccountNumber: String(form.get('bankAccountNumber') ?? ''),
          bankName: String(form.get('bankName') ?? ''),
          ifsc: String(form.get('ifsc') ?? ''),
        },
      }).unwrap();
      toast.success('Bank details saved.');
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to save bank details.'));
    }
  }

  if (isLoading) {
    return <PageLoading compact message="Loading payroll…" />;
  }
  if (isError) {
    return <p className="text-sm">Unable to load payroll details.</p>;
  }

  return (
    <div className="max-w-3xl space-y-10">
      <form key={`compensation-${stored?.id ?? 'new'}`} onSubmit={onSavePay} className="space-y-5">
        <Meta>Compensation</Meta>
        <p className="text-sm text-muted">
          {canManage
            ? 'Basic is the pay key. HRA and Special allowance are each 50% of Basic. A new effective date keeps history. Same date updates that row. Published salary slips are not changed.'
            : 'Compensation, deductions, PAN, and bank details. Published salary slips stay under Payroll.'}
        </p>
        {canManage && stored && !isNewStructureMaster(stored) ? (
          <p className="text-sm text-muted">
            This record still uses the earlier pay split. The Basic shown is the new-structure Basic for the same package.
            Saving keeps the earlier row and writes the new structure from the effective date.
          </p>
        ) : null}
        <div>
          <Label htmlFor="effectiveFrom">Effective from</Label>
          <Input
            id="effectiveFrom"
            name="effectiveFrom"
            type="date"
            required
            value={effectiveFrom}
            onChange={(event) => setEffectiveFrom(event.target.value)}
            disabled={!canManage}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {[...EARNINGS, ...DEDUCTIONS].map((item) => (
            <div key={item.name}>
              <Label htmlFor={item.name}>{item.label}</Label>
              {canManage ? (
                <Input
                  id={item.name}
                  name={item.name}
                  type="number"
                  min={0}
                  step={0.01}
                  {...(item.key === 'basic'
                    ? {
                        value: basic,
                        onChange: (event: ChangeEvent<HTMLInputElement>) => setBasic(event.target.value),
                      }
                    : { defaultValue: current ? current[item.key] : '' })}
                  placeholder="0"
                />
              ) : (
                <p className="mt-1 text-sm">{current ? amount(current[item.key]) : '—'}</p>
              )}
            </div>
          ))}
          <div>
            <Label>HRA</Label>
            <p className="mt-1 text-sm">{canManage || current ? amount(derived.hra) : '—'}</p>
          </div>
          <div>
            <Label>Special allowance</Label>
            <p className="mt-1 text-sm">{canManage || current ? amount(derived.specialAllowance) : '—'}</p>
          </div>
        </div>
        {canManage ? (
          <Button type="submit" disabled={savingPay}>
            {savingPay ? 'Saving…' : 'Save compensation'}
          </Button>
        ) : null}
      </form>

      <form key={`payment-${payment?.updatedAt ?? 'new'}`} onSubmit={onSaveBank} className="space-y-5">
        <Meta>Bank / PAN</Meta>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="pan">PAN</Label>
            {canManage ? (
              <Input id="pan" name="pan" maxLength={10} defaultValue={payment?.pan ?? ''} autoComplete="off" />
            ) : (
              <p className="mt-1 text-sm">{payment?.pan || '—'}</p>
            )}
          </div>
          <div>
            <Label htmlFor="ifsc">IFSC</Label>
            {canManage ? (
              <Input id="ifsc" name="ifsc" maxLength={11} defaultValue={payment?.ifsc ?? ''} autoComplete="off" />
            ) : (
              <p className="mt-1 text-sm">{payment?.ifsc || '—'}</p>
            )}
          </div>
          <div>
            <Label htmlFor="bankName">Bank name</Label>
            {canManage ? (
              <Input id="bankName" name="bankName" defaultValue={payment?.bankName ?? ''} />
            ) : (
              <p className="mt-1 text-sm">{payment?.bankName || '—'}</p>
            )}
          </div>
          <div>
            <Label htmlFor="bankAccountNumber">Account number</Label>
            {canManage ? (
              <Input
                id="bankAccountNumber"
                name="bankAccountNumber"
                defaultValue={payment?.bankAccountNumber ?? ''}
                autoComplete="off"
              />
            ) : (
              <p className="mt-1 text-sm">{payment?.bankAccountNumber || '—'}</p>
            )}
          </div>
        </div>
        {canManage ? (
          <Button type="submit" disabled={savingBank}>
            {savingBank ? 'Saving…' : 'Save bank details'}
          </Button>
        ) : null}
      </form>

      {(data?.data.history.length ?? 0) > 1 ? (
        <div>
          <Meta>History</Meta>
          <ul className="mt-3 space-y-2 text-sm">
            {data?.data.history.map((row) => {
              const shown = compensationFormFromMaster(row);
              return (
                <li key={row.id}>
                  {row.effectiveFrom.slice(0, 10)} · Basic {amount(shown.basic)} · HRA {amount(shown.hra)}
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
