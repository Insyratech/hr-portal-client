'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { StatusMessage } from '@/components/ui/status-message';
import { InventorySearchSelect } from '@/features/inventory/inventory-search-select';
import { SELECT_CLASS } from '@/features/inventory/inventory-constants';
import { apiErrorMessage } from '@/lib/api-error';
import { formatIstDateTime } from '@/lib/ist-format';
import { useSubmitInventoryPublicDistilledWaterMutation } from '@/store/api/api';
import type {
  InventoryDistilledWaterSubmitResult,
  InventoryPublicDistilledWaterCard,
} from '@/types/api';

function istDateTimeLocal(value: string): string {
  const date = new Date(value);
  const source = Number.isNaN(date.getTime()) ? new Date() : date;
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(source);
  const read = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value ?? '';
  return `${read('year')}-${read('month')}-${read('day')}T${read('hour')}:${read('minute')}`;
}

export function DistilledWaterScanCard({
  token,
  card,
  online,
}: {
  token: string;
  card: InventoryPublicDistilledWaterCard;
  online: boolean;
}) {
  const [submit, { isLoading }] = useSubmitInventoryPublicDistilledWaterMutation();
  const [employeeId, setEmployeeId] = useState('');
  const [labCode, setLabCode] = useState('');
  const [amount, setAmount] = useState('');
  const [unit, setUnit] = useState<'mL' | 'L'>('mL');
  const [ph, setPh] = useState('');
  const [tds, setTds] = useState('');
  const [preparedAt, setPreparedAt] = useState(() => istDateTimeLocal(card.preparedAtDefault));
  const [error, setError] = useState('');
  const [result, setResult] = useState<InventoryDistilledWaterSubmitResult | null>(null);

  const employees = useMemo(
    () =>
      card.employees.map((employee) => ({
        value: employee.id,
        name: employee.fullName,
        label: `${employee.fullName} (${employee.employeeCode})`,
      })),
    [card.employees],
  );

  async function onSubmit() {
    setError('');
    if (!employeeId) {
      setError('Select your name.');
      return;
    }
    if (!labCode.trim()) {
      setError('Enter the lab code.');
      return;
    }
    const amountValue = Number(amount);
    if (!Number.isFinite(amountValue) || amountValue <= 0) {
      setError('Enter the amount.');
      return;
    }
    const phValue = Number(ph);
    if (!Number.isFinite(phValue) || phValue < 0 || phValue > 14) {
      setError('Enter a pH between 0 and 14.');
      return;
    }
    const tdsValue = Number(tds);
    if (!Number.isFinite(tdsValue) || tdsValue < 0) {
      setError('Enter the TDS value.');
      return;
    }
    if (!preparedAt) {
      setError('Enter the preparation date and time.');
      return;
    }
    try {
      const response = await submit({
        token,
        body: {
          employeeId,
          labCode: labCode.trim(),
          amount: amountValue,
          unit,
          ph: phValue,
          tds: tdsValue,
          preparedAt: `${preparedAt.length === 16 ? `${preparedAt}:00` : preparedAt}+05:30`,
        },
      }).unwrap();
      setResult(response.data);
    } catch (cause) {
      setError(apiErrorMessage(cause, 'Distilled water was not recorded.'));
    }
  }

  if (result) {
    return (
      <main className="mx-auto max-w-md px-4 py-10">
        <h1 className="text-lg font-medium">Distilled water recorded</h1>
        <p className="mt-2 text-sm text-muted">
          {result.labCode} · {result.amountMl} mL · pH {result.ph} · TDS {result.tds}
        </p>
        <p className="mt-1 text-sm text-muted">
          {result.employeeName} · {formatIstDateTime(result.preparedAt)}
        </p>
        <p className="mt-4 text-sm">Inside lab stock was updated for this batch.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button
            type="button"
            onClick={() => {
              setResult(null);
              setLabCode('');
              setAmount('');
              setPh('');
              setTds('');
              setPreparedAt(istDateTimeLocal(new Date().toISOString()));
            }}
          >
            Record another batch
          </Button>
          <Link href="/scan" className="self-center text-sm underline-offset-2 hover:underline">
            Scan another label
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-md px-4 py-10">
      <h1 className="text-lg font-medium">{card.name}</h1>
      <p className="mt-2 text-sm text-muted">{card.message}</p>
      {!online ? (
        <p className="mt-3 text-sm text-danger">You are offline. Connect before submitting.</p>
      ) : null}
      <div className="mt-8 space-y-5">
        <div>
          <Label htmlFor="dw-employee">1. Your name</Label>
          <InventorySearchSelect
            id="dw-employee"
            label="Employee"
            value={employeeId}
            onChange={setEmployeeId}
            options={employees}
            emptyLabel="Select employee"
            searchPlaceholder="Search employee name or ID…"
          />
        </div>
        <div>
          <Label htmlFor="dw-lab-code">2. Lab code</Label>
          <Input
            id="dw-lab-code"
            value={labCode}
            onChange={(event) => setLabCode(event.target.value)}
            placeholder="Lab code on the bottle"
            autoComplete="off"
          />
        </div>
        <div className="grid grid-cols-[1fr_6rem] gap-3">
          <div>
            <Label htmlFor="dw-amount">3. Amount</Label>
            <Input
              id="dw-amount"
              inputMode="decimal"
              value={amount}
              onChange={(event) => setAmount(event.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="dw-unit">Unit</Label>
            <select
              id="dw-unit"
              className={SELECT_CLASS}
              value={unit}
              onChange={(event) => setUnit(event.target.value === 'L' ? 'L' : 'mL')}
            >
              <option value="mL">mL</option>
              <option value="L">L</option>
            </select>
          </div>
        </div>
        <div>
          <Label htmlFor="dw-ph">4. pH</Label>
          <Input
            id="dw-ph"
            inputMode="decimal"
            value={ph}
            onChange={(event) => setPh(event.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="dw-tds">5. TDS</Label>
          <Input
            id="dw-tds"
            inputMode="decimal"
            value={tds}
            onChange={(event) => setTds(event.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="dw-prepared">6. Date of preparation</Label>
          <Input
            id="dw-prepared"
            type="datetime-local"
            value={preparedAt}
            onChange={(event) => setPreparedAt(event.target.value)}
          />
        </div>
        {error ? <StatusMessage tone="danger">{error}</StatusMessage> : null}
        <Button type="button" disabled={!online || isLoading} onClick={() => void onSubmit()}>
          {isLoading ? 'Submitting…' : 'Submit'}
        </Button>
      </div>
    </main>
  );
}
