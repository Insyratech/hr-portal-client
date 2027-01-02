'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Suspense,
  useState,
  type FormEvent,
  type InputHTMLAttributes,
  type ReactNode,
} from 'react';
import type { DataTableColumn } from '@/components/dashboard/data-table';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { apiErrorMessage } from '@/lib/api-error';
import {
  useCompleteQmsBmrMutation,
  useGetQmsBmrListQuery,
  useGetQmsBmrQuery,
  useStartQmsBmrMutation,
} from '@/store/api/api';
import type { QmsFormTemplate } from '@/types/api';
import { downloadQmsBmr } from './download-qms-form';
import { QmsViewButton } from './qms-view-button';
import { viewQmsBmrReport, viewQmsFormTemplate } from './view-qms-document';
import {
  type BmrCalculation,
  type BmrInitialData,
  type BmrList,
  type BmrMaterial,
  type BmrPerson,
  type BmrQcData,
  type BmrRecord,
} from './qms-bmr-types';
import { QmsPreviewTable } from './qms-preview-table';
import { UploadCompletedAudit } from './qms-uploaded-documents';
import { formatIstDateTime } from '@/lib/ist-format';

const SELECT_CLASS = 'h-10 w-full rounded border border-border bg-background px-3 text-sm';
const DEFAULT_STORAGE =
  'Borosilicate glass bottle; Room temperature (15–25°C). Shelf life: 12 months from preparation.';

function indiaNow() {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(new Date());
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((item) => item.type === type)?.value ?? '';
  return {
    date: `${part('year')}-${part('month')}-${part('day')}`,
    time: `${part('hour')}:${part('minute')}`,
  };
}

function displayDate(value: string) {
  if (!value) return '—';
  const [year, month, day] = value.split('-');
  return `${day}/${month}/${year}`;
}

function displayTime(value: string) {
  const [hour = 0, minute = 0] = value.split(':').map(Number);
  return `${String(hour % 12 || 12).padStart(2, '0')}:${String(minute).padStart(2, '0')} ${hour >= 12 ? 'PM' : 'AM'}`;
}


function statusLabel(record: BmrRecord) {
  if (record.status === 'processing') return 'Processing';
  return record.uploaded ? 'Signed copy uploaded' : 'Awaiting signed copy';
}

function formPath(code: string) {
  return `/qms/forms/${code}`;
}

function recordPath(code: string, id: string) {
  return `${formPath(code)}?bmr=${encodeURIComponent(id)}`;
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-4 rounded border border-border p-4 sm:p-5">
      <div>
        <h2 className="text-sm font-semibold uppercase tracking-wide">{title}</h2>
        {description ? <p className="mt-1 text-sm text-muted">{description}</p> : null}
      </div>
      {children}
    </section>
  );
}

type FieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'id' | 'value' | 'onChange'> & {
  id: string;
  label: string;
  value: string;
  onValue: (value: string) => void;
  hint?: string;
};

function Field({ id, label, value, onValue, hint, required = true, ...input }: FieldProps) {
  return (
    <div className="min-w-0">
      <Label htmlFor={id} className="normal-case tracking-normal text-sm">
        {label}
        {required ? ' *' : ''}
      </Label>
      <Input
        {...input}
        id={id}
        value={value}
        required={required}
        autoComplete="off"
        aria-describedby={hint ? `${id}-hint` : undefined}
        onChange={(event) => onValue(event.target.value)}
      />
      {hint ? (
        <p id={`${id}-hint`} className="mt-1 text-xs text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

function Choice<T extends string>({
  name,
  label,
  value,
  options,
  onChange,
}: {
  name: string;
  label: string;
  value: T | '';
  options: ReadonlyArray<{ value: T; label: string }>;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-sm">{label} *</legend>
      <div className="flex min-h-10 flex-wrap items-center gap-5">
        {options.map((option) => (
          <label key={option.value} className="flex cursor-pointer items-center gap-2 text-sm">
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              required
              onChange={() => onChange(option.value)}
            />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const YES_NO = [
  { value: 'Yes', label: 'Yes' },
  { value: 'No', label: 'No' },
] as const;

function Journey({ current }: { current: 1 | 2 | 3 }) {
  const steps = [
    {
      title: 'Phase 1: Initial information',
      description: 'Product description, materials, and calculations',
    },
    { title: 'Phase 2: QC results', description: 'Complete after preparing the reagent' },
    { title: 'Download and upload', description: 'Download the report and upload the signed copy' },
  ];
  return (
    <ol className="mb-6 grid gap-3 md:grid-cols-3" aria-label="BMR journey">
      {steps.map((step, index) => {
        const number = index + 1;
        const active = number === current;
        const done = number < current;
        return (
          <li
            key={step.title}
            aria-current={active ? 'step' : undefined}
            className={`rounded border p-3 ${active ? 'border-foreground bg-surface' : 'border-border'}`}
          >
            <p className="text-sm font-medium">
              {done ? '✓ ' : `${number}. `}
              {step.title}
            </p>
            <p className="mt-1 text-xs text-muted">{step.description}</p>
          </li>
        );
      })}
    </ol>
  );
}

function ErrorMessage({ message }: { message: string }) {
  return message ? (
    <p role="alert" className="rounded border border-red-500/50 p-3 text-sm text-red-500">
      {message}
    </p>
  ) : null;
}

type Column<T> = {
  key: keyof T & string;
  label: string;
  placeholder: string;
  maxLength?: number;
  type?: 'text' | 'number' | 'date';
};

const MATERIAL_COLUMNS: Column<BmrMaterial>[] = [
  { key: 'material', label: 'Material', placeholder: 'e.g. Buffer component', maxLength: 60 },
  { key: 'reagent', label: 'Reagent', placeholder: 'e.g. Tris base', maxLength: 80 },
  { key: 'lotNumber', label: 'Lot No.', placeholder: 'e.g. LOT-2026-001', maxLength: 40 },
  { key: 'manufacturer', label: 'Manufacturer', placeholder: 'e.g. Sigma-Aldrich', maxLength: 60 },
  { key: 'expiryDate', label: 'Expiry Date', placeholder: 'DD/MM/YYYY', type: 'date' },
];

const CALCULATION_COLUMNS: Column<BmrCalculation>[] = [
  { key: 'calculation', label: 'Calculation', placeholder: 'e.g. Weighing', maxLength: 60 },
  { key: 'reagent', label: 'Reagent', placeholder: 'e.g. Tris base', maxLength: 80 },
  {
    key: 'theoreticalAmount',
    label: 'Theoretical Amount',
    placeholder: 'e.g. 12.11',
    type: 'number',
  },
  { key: 'actualAmount', label: 'Actual Amount Used', placeholder: 'e.g. 12.10', type: 'number' },
  { key: 'units', label: 'Units', placeholder: 'e.g. g, mL', maxLength: 20 },
];

const emptyMaterial = (): BmrMaterial => ({
  material: '',
  reagent: '',
  lotNumber: '',
  manufacturer: '',
  expiryDate: '',
});

const emptyCalculation = (): BmrCalculation => ({
  calculation: '',
  reagent: '',
  theoreticalAmount: '',
  actualAmount: '',
  units: '',
});

function EntryRows<T extends Record<string, string>>({
  prefix,
  singular,
  rows,
  columns,
  max,
  create,
  onChange,
  minDate,
}: {
  prefix: string;
  singular: string;
  rows: T[];
  columns: Column<T>[];
  max: number;
  create: () => T;
  onChange: (rows: T[]) => void;
  minDate?: string;
}) {
  return (
    <div className="space-y-3">
      {rows.map((row, index) => (
        <div key={index} className="rounded border border-border p-3">
          <div className="mb-3 flex items-center justify-between gap-2">
            <span className="text-xs text-muted">
              {singular} {index + 1}
            </span>
            {rows.length > 1 ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                aria-label={`Remove ${singular.toLowerCase()} ${index + 1}`}
                onClick={() => onChange(rows.filter((_, rowIndex) => rowIndex !== index))}
              >
                Remove
              </Button>
            ) : null}
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {columns.map((column) => (
              <Field
                key={column.key}
                id={`${prefix}-${index}-${column.key}`}
                label={column.label}
                type={column.type ?? 'text'}
                value={row[column.key] ?? ''}
                placeholder={column.placeholder}
                maxLength={column.type === 'number' ? 12 : column.maxLength}
                min={column.type === 'number' ? 0 : column.type === 'date' ? minDate : undefined}
                step={column.type === 'number' ? 'any' : undefined}
                onValue={(value) =>
                  onChange(
                    rows.map((item, rowIndex) =>
                      rowIndex === index ? { ...item, [column.key]: value } : item,
                    ),
                  )
                }
              />
            ))}
          </div>
        </div>
      ))}
      {rows.length < max ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onChange([...rows, create()])}
        >
          Add {singular.toLowerCase()}
        </Button>
      ) : (
        <p className="text-xs text-muted">Maximum of {max} rows reached.</p>
      )}
    </div>
  );
}

function InitialForm({ form }: { form: QmsFormTemplate }) {
  const router = useRouter();
  const toast = useToast();
  const [start, { isLoading }] = useStartQmsBmrMutation();
  const [error, setError] = useState('');
  const [data, setData] = useState<BmrInitialData>(() => {
    const now = indiaNow();
    return {
      reagentName: '',
      documentReference: '',
      batchId: '',
      preparationDate: now.date,
      startTime: now.time,
      materials: [emptyMaterial()],
      calculations: [emptyCalculation()],
    };
  });
  const references = form.referenceDocuments ?? [];

  function update<K extends keyof BmrInitialData>(key: K, value: BmrInitialData[K]) {
    setData((current) => ({ ...current, [key]: value }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isLoading) return;
    setError('');
    try {
      const result = await start({ ...data, templateCode: form.code }).unwrap();
      toast.success(`Preparation started. BMR ID: ${result.data.documentId}`);
      router.replace(recordPath(form.code, result.data.id));
    } catch (cause) {
      setError(apiErrorMessage(cause, 'Unable to start preparation.'));
    }
  }

  return (
    <>
      <Journey current={1} />
      <form className="space-y-6" onSubmit={submit}>
        <fieldset disabled={isLoading} className="min-w-0 space-y-6">
          <Section title="Product description">
            <div className="grid gap-4 md:grid-cols-2">
              <Field
                id="bmr-reagent-name"
                label="Reagent Name"
                value={data.reagentName}
                onValue={(value) => update('reagentName', value)}
                placeholder="e.g. Tris-EDTA buffer"
                maxLength={100}
              />
              {references.length > 0 ? (
                <div className="min-w-0">
                  <Label
                    htmlFor="bmr-document-reference"
                    className="normal-case tracking-normal text-sm"
                  >
                    Document Reference *
                  </Label>
                  <select
                    id="bmr-document-reference"
                    className={SELECT_CLASS}
                    required
                    value={data.documentReference}
                    onChange={(event) => update('documentReference', event.target.value)}
                  >
                    <option value="" disabled>
                      Select reference document
                    </option>
                    {references.map((document) => {
                      const reference = `${document.documentName} — ${document.documentId}`;
                      return (
                        <option key={document.id} value={reference}>
                          {reference}
                        </option>
                      );
                    })}
                  </select>
                </div>
              ) : (
                <Field
                  id="bmr-document-reference"
                  label="Document Reference"
                  value={data.documentReference}
                  onValue={(value) => update('documentReference', value)}
                  placeholder="e.g. Reagent Preparation SOP / 30M/26-27/QAQC/REA/002"
                  maxLength={250}
                  hint="No approved documents are available in this department. Enter the reference document or SOP."
                />
              )}
              <Field
                id="bmr-batch-id"
                label="Batch ID"
                value={data.batchId}
                onValue={(value) => update('batchId', value)}
                placeholder="e.g. BATCH-2026-001"
                maxLength={60}
              />
              <div className="grid grid-cols-2 gap-3">
                <Field
                  id="bmr-preparation-date"
                  label="Date of Preparation"
                  type="date"
                  value={data.preparationDate}
                  onValue={(value) => update('preparationDate', value)}
                  placeholder="DD/MM/YYYY"
                />
                <Field
                  id="bmr-start-time"
                  label="Start Time"
                  type="time"
                  value={data.startTime}
                  onValue={(value) => update('startTime', value)}
                  placeholder="HH:MM AM/PM"
                />
              </div>
            </div>
          </Section>

          <Section title="Materials used" description="Add up to 5 materials used in this batch.">
            <EntryRows
              prefix="bmr-material"
              singular="Material"
              rows={data.materials}
              columns={MATERIAL_COLUMNS}
              max={5}
              create={emptyMaterial}
              onChange={(rows) => update('materials', rows)}
              minDate={data.preparationDate}
            />
          </Section>

          <Section title="Calculations" description="Add up to 6 calculations for this batch.">
            <EntryRows
              prefix="bmr-calculation"
              singular="Calculation"
              rows={data.calculations}
              columns={CALCULATION_COLUMNS}
              max={6}
              create={emptyCalculation}
              onChange={(rows) => update('calculations', rows)}
            />
          </Section>
        </fieldset>
        <ErrorMessage message={error} />
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={isLoading}>
            {isLoading ? 'Starting…' : 'Start preparation'}
          </Button>
          <Button asChild variant="outline">
            <Link href={formPath(form.code)}>Cancel</Link>
          </Button>
          <p className="text-sm text-muted">
            The BMR will be saved as Processing. Return to it after preparation to enter QC results.
          </p>
        </div>
      </form>
    </>
  );
}

function InitialSummary({ initial }: { initial: BmrInitialData }) {
  return (
    <Section title="Product description">
      <dl className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
        {[
          ['Reagent Name', initial.reagentName],
          ['Document Reference', initial.documentReference],
          ['Batch ID', initial.batchId],
          [
            'Date of Preparation',
            `${displayDate(initial.preparationDate)}, start ${displayTime(initial.startTime)}`,
          ],
        ].map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-xs text-muted">{label}</dt>
            <dd className="mt-1 [overflow-wrap:anywhere]">{value}</dd>
          </div>
        ))}
      </dl>
      <details className="border-t border-border pt-3 text-sm">
        <summary className="cursor-pointer font-medium">Materials used and calculations</summary>
        <div className="mt-3 space-y-4 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left">
            <thead>
              <tr className="border-b border-border">
                {MATERIAL_COLUMNS.map((column) => (
                  <th key={column.key} className="px-2 py-2 font-medium">
                    {column.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {initial.materials.map((material, index) => (
                <tr key={index} className="border-b border-border">
                  {MATERIAL_COLUMNS.map((column) => (
                    <td key={column.key} className="px-2 py-2">
                      {column.type === 'date'
                        ? displayDate(material[column.key])
                        : material[column.key]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <table className="w-full min-w-[640px] text-left">
            <thead>
              <tr className="border-b border-border">
                {CALCULATION_COLUMNS.map((column) => (
                  <th key={column.key} className="px-2 py-2 font-medium">
                    {column.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {initial.calculations.map((calculation, index) => (
                <tr key={index} className="border-b border-border">
                  {CALCULATION_COLUMNS.map((column) => (
                    <td key={column.key} className="px-2 py-2">
                      {calculation[column.key]}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </Section>
  );
}

function PersonFields({
  prefix,
  title,
  value,
  onChange,
  required,
  minDate,
}: {
  prefix: string;
  title: string;
  value: BmrPerson;
  onChange: (value: BmrPerson) => void;
  required: boolean;
  minDate: string;
}) {
  const active = required || Object.values(value).some((field) => field.trim() !== '');
  const fields: Array<{
    key: keyof BmrPerson;
    label: string;
    placeholder: string;
    maxLength?: number;
  }> = [
    { key: 'name', label: 'Name', placeholder: 'Enter full name', maxLength: 60 },
    { key: 'employeeNumber', label: 'Emp. No.', placeholder: 'e.g. EMP-001', maxLength: 30 },
    { key: 'role', label: 'Role', placeholder: 'e.g. QC Analyst', maxLength: 60 },
    { key: 'date', label: 'Date', placeholder: 'DD/MM/YYYY' },
  ];
  return (
    <fieldset className="min-w-0 rounded border border-border p-3">
      <legend className="px-1 text-sm font-medium">
        {title}
        {required ? '' : ' (optional)'}
      </legend>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {fields.map((field) => (
          <Field
            key={field.key}
            id={`${prefix}-${field.key}`}
            label={field.label}
            type={field.key === 'date' ? 'date' : 'text'}
            value={value[field.key]}
            placeholder={field.placeholder}
            maxLength={field.maxLength}
            required={active}
            min={field.key === 'date' ? minDate : undefined}
            onValue={(next) => onChange({ ...value, [field.key]: next })}
          />
        ))}
      </div>
    </fieldset>
  );
}

function outside(value: string, min: number, max: number) {
  if (value.trim() === '') return false;
  const numeric = Number(value);
  return Number.isFinite(numeric) && (numeric < min || numeric > max);
}

function QcForm({
  record,
  operator,
  onCancel,
}: {
  record: BmrRecord;
  operator: BmrList['operator'];
  onCancel: () => void;
}) {
  const toast = useToast();
  const [complete, { isLoading }] = useCompleteQmsBmrMutation();
  const [error, setError] = useState('');
  const [data, setData] = useState<BmrQcData>(() => {
    const now = indiaNow();
    const emptyPerson = { name: '', employeeNumber: '', role: '', date: '' };
    return {
      endTime: now.time,
      measurementTemperature: '',
      appearance: '',
      sterilized: '',
      autoclaveId: '',
      postAutoclavePh: '',
      preparedVolume: '',
      storage: DEFAULT_STORAGE,
      labelApplied: '',
      labelVerifiedBy: '',
      operator: { ...operator, date: now.date },
      secondPerson: { ...emptyPerson },
      reviewer: { ...emptyPerson },
      deviation: '',
      ncrNumber: '',
    };
  });

  function update<K extends keyof BmrQcData>(key: K, value: BmrQcData[K]) {
    setData((current) => ({ ...current, [key]: value }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isLoading) return;
    setError('');
    try {
      await complete({ id: record.id, qc: data }).unwrap();
      toast.success('BMR completed. Download the report for signatures.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (cause) {
      setError(apiErrorMessage(cause, 'Unable to complete the BMR.'));
    }
  }

  const phOutside = outside(data.postAutoclavePh, 7.95, 8.05);
  const volumeOutside = outside(data.preparedVolume, 998, 1002);

  return (
    <form className="space-y-6" onSubmit={submit}>
      <fieldset disabled={isLoading} className="min-w-0 space-y-6">
        <Section title="QC results">
          <div className="grid gap-4 md:grid-cols-2">
            <Field
              id="bmr-end-time"
              label="Preparation End Time"
              type="time"
              value={data.endTime}
              onValue={(value) => update('endTime', value)}
              placeholder="HH:MM AM/PM"
            />
            <Field
              id="bmr-temperature"
              label="Measurement Temperature (°C)"
              type="number"
              step="any"
              min={-273.15}
              value={data.measurementTemperature}
              onValue={(value) => update('measurementTemperature', value)}
              placeholder="e.g. 25"
            />
            <Choice
              name="bmr-appearance"
              label="Appearance"
              value={data.appearance}
              options={[
                { value: 'Pass', label: 'Pass' },
                { value: 'Fail', label: 'Fail' },
              ]}
              onChange={(value) => update('appearance', value)}
            />
            <Choice
              name="bmr-sterilized"
              label="Sterilization: Autoclave at 121°C & 15 psi for 15 minutes"
              value={data.sterilized}
              options={YES_NO}
              onChange={(value) => update('sterilized', value)}
            />
            <Field
              id="bmr-autoclave"
              label="Autoclave ID"
              value={data.autoclaveId}
              onValue={(value) => update('autoclaveId', value)}
              placeholder="e.g. AUTOCLAVE-01"
              maxLength={60}
              required={data.sterilized !== 'No'}
            />
            <div>
              <Field
                id="bmr-ph"
                label="Post-Autoclave pH"
                type="number"
                step="any"
                min={0}
                max={14}
                value={data.postAutoclavePh}
                onValue={(value) => update('postAutoclavePh', value)}
                placeholder="e.g. 8.00"
                hint="Specification: 8.0 ± 0.05 at 25°C"
              />
              {phOutside ? (
                <p className="mt-1 text-xs text-amber-500">
                  Outside specification. Record a deviation if applicable.
                </p>
              ) : null}
            </div>
            <div>
              <Field
                id="bmr-volume"
                label="Prepared Volume (mL)"
                type="number"
                step="any"
                min={0.001}
                value={data.preparedVolume}
                onValue={(value) => update('preparedVolume', value)}
                placeholder="e.g. 1000"
                hint="Specification: 1000 mL ± 2 mL"
              />
              {volumeOutside ? (
                <p className="mt-1 text-xs text-amber-500">
                  Outside specification. Record a deviation if applicable.
                </p>
              ) : null}
            </div>
            <div className="min-w-0">
              <Label htmlFor="bmr-storage" className="normal-case tracking-normal text-sm">
                Storage *
              </Label>
              <textarea
                id="bmr-storage"
                className="min-h-20 w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground outline-none placeholder:text-muted focus:border-foreground"
                required
                maxLength={180}
                value={data.storage}
                placeholder="Enter container, storage conditions, and shelf life"
                onChange={(event) => update('storage', event.target.value)}
              />
            </div>
            <Choice
              name="bmr-label-applied"
              label="Label Applied"
              value={data.labelApplied}
              options={YES_NO}
              onChange={(value) => update('labelApplied', value)}
            />
            <Field
              id="bmr-label-verified"
              label="Label Verified By"
              value={data.labelVerifiedBy}
              onValue={(value) => update('labelVerifiedBy', value)}
              placeholder="Enter the name of the person who verified the label"
              maxLength={100}
              required={data.labelApplied !== 'No'}
            />
          </div>
        </Section>

        <Section
          title="Verification"
          description="Optional verification and reviewer details can also be completed on the printed report."
        >
          <PersonFields
            prefix="bmr-operator"
            title="Operator"
            value={data.operator}
            onChange={(value) => update('operator', value)}
            required
            minDate={record.initial.preparationDate}
          />
          <PersonFields
            prefix="bmr-second-person"
            title="2nd-Person Verification"
            value={data.secondPerson}
            onChange={(value) => update('secondPerson', value)}
            required={false}
            minDate={record.initial.preparationDate}
          />
          <PersonFields
            prefix="bmr-reviewer"
            title="Reviewer"
            value={data.reviewer}
            onChange={(value) => update('reviewer', value)}
            required={false}
            minDate={record.initial.preparationDate}
          />
        </Section>

        <Section title="Deviation">
          <div className="grid gap-4 md:grid-cols-2">
            <Choice
              name="bmr-deviation"
              label="Deviation"
              value={data.deviation}
              options={[
                { value: 'none', label: 'No deviations noted' },
                { value: 'recorded', label: 'Deviation recorded on NCR' },
              ]}
              onChange={(value) => update('deviation', value)}
            />
            {data.deviation === 'recorded' ? (
              <Field
                id="bmr-ncr"
                label="NCR No."
                value={data.ncrNumber}
                onValue={(value) => update('ncrNumber', value)}
                placeholder="e.g. NCR-2026-001"
                maxLength={60}
              />
            ) : null}
          </div>
        </Section>
      </fieldset>
      <ErrorMessage message={error} />
      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" disabled={isLoading}>
          {isLoading ? 'Completing…' : 'Complete BMR'}
        </Button>
        <Button type="button" variant="outline" disabled={isLoading} onClick={onCancel}>
          Back
        </Button>
        <p className="text-sm text-muted">
          Completing the BMR locks both phases and creates the report.
        </p>
      </div>
    </form>
  );
}

function CompletedBmr({ record, form }: { record: BmrRecord; form: QmsFormTemplate }) {
  const toast = useToast();
  const [downloading, setDownloading] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);

  async function download() {
    setDownloading(true);
    try {
      await downloadQmsBmr(record.id, record.documentId);
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to download the BMR report.'));
    } finally {
      setDownloading(false);
    }
  }

  return (
    <Section title="Signed document">
      <p className="text-sm text-muted">
        {record.uploaded
          ? 'The signed copy of this BMR has been uploaded to the department documents.'
          : 'Download the two-page report, obtain the signatures, and upload the signed PDF or photo.'}
      </p>
      {record.qc ? (
        <dl className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
          {[
            ['Preparation End Time', displayTime(record.qc.endTime)],
            ['Appearance', record.qc.appearance],
            ['Post-Autoclave pH', record.qc.postAutoclavePh],
            ['Prepared Volume', `${record.qc.preparedVolume} mL`],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-xs text-muted">{label}</dt>
              <dd className="mt-1">{value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      <div className="flex flex-wrap gap-3">
        <QmsViewButton
          name={record.documentId}
          onView={(preview) => viewQmsBmrReport(record.id, preview)}
        />
        <Button type="button" onClick={() => void download()} disabled={downloading}>
          {downloading ? 'Downloading…' : 'Download document'}
        </Button>
        {!record.uploaded ? (
          <Button type="button" variant="outline" onClick={() => setUploadOpen(true)}>
            Upload completed document
          </Button>
        ) : null}
      </div>
      {uploadOpen ? (
        <UploadCompletedAudit
          departmentId={record.departmentId}
          departmentName={form.departmentName}
          initialDocumentId={record.documentId}
          lockDocument
          onClose={() => setUploadOpen(false)}
        />
      ) : null}
    </Section>
  );
}

function BmrDetail({ id, form }: { id: string; form: QmsFormTemplate }) {
  const query = useGetQmsBmrQuery(id, { refetchOnMountOrArgChange: true });
  const list = useGetQmsBmrListQuery(form.code, { refetchOnMountOrArgChange: true });
  const [continuing, setContinuing] = useState(false);
  const record = query.currentData?.data;

  if (query.isError) {
    return <ErrorMessage message={apiErrorMessage(query.error, 'Unable to load this BMR.')} />;
  }
  if (!record) return <p className="text-sm text-muted">Loading BMR…</p>;
  if (record.templateCode !== form.code) {
    return <ErrorMessage message="This BMR belongs to a different department form." />;
  }

  return (
    <div className="space-y-6">
      <Journey current={record.status === 'completed' ? 3 : 2} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <dl className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <div>
            <dt className="text-xs text-muted">BMR ID</dt>
            <dd className="break-words font-medium">{record.documentId}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted">File ID</dt>
            <dd>{record.fileNumber}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Status</dt>
            <dd>{statusLabel(record)}</dd>
          </div>
        </dl>
        <Button asChild variant="outline" size="sm">
          <Link href={formPath(form.code)}>All my BMRs</Link>
        </Button>
      </div>

      <InitialSummary initial={record.initial} />

      {record.status === 'completed' ? (
        <CompletedBmr record={record} form={form} />
      ) : continuing && list.data?.data ? (
        <QcForm
          key={record.id}
          record={record}
          operator={list.data.data.operator}
          onCancel={() => setContinuing(false)}
        />
      ) : (
        <Section title="Preparation in progress">
          <p className="text-sm text-muted">
            Started {formatIstDateTime(record.startedAt)}. Your initial information is saved. After
            preparing the reagent, continue to enter the QC results.
          </p>
          {list.isError ? (
            <ErrorMessage
              message={apiErrorMessage(list.error, 'Unable to load operator details.')}
            />
          ) : null}
          <Button type="button" disabled={!list.data?.data} onClick={() => setContinuing(true)}>
            Continue to QC results
          </Button>
        </Section>
      )}
    </div>
  );
}

function BmrOverview({ form }: { form: QmsFormTemplate }) {
  const query = useGetQmsBmrListQuery(form.code, { refetchOnMountOrArgChange: true });
  const records = query.data?.data.records ?? [];

  const columns: DataTableColumn<BmrRecord>[] = [
    {
      id: 'document',
      header: 'BMR ID',
      cell: (row) => (
        <Link href={recordPath(form.code, row.id)} className="whitespace-nowrap font-medium hover:underline">
          {row.documentId}
        </Link>
      ),
    },
    { id: 'reagent', header: 'Reagent', cell: (row) => row.initial.reagentName },
    { id: 'batch', header: 'Batch ID', cell: (row) => row.initial.batchId },
    { id: 'started', header: 'Started', cell: (row) => formatIstDateTime(row.startedAt) },
    { id: 'status', header: 'Status', cell: (row) => statusLabel(row) },
    {
      id: 'action',
      header: 'Action',
      cell: (row) =>
        row.status === 'processing' ? (
          <Button asChild size="sm">
            <Link href={recordPath(form.code, row.id)}>Continue</Link>
          </Button>
        ) : (
          <QmsViewButton
            name={row.documentId}
            onView={(preview) => viewQmsBmrReport(row.id, preview)}
          />
        ),
    },
  ];

  function section(title: string, rows: BmrRecord[], emptyTitle: string, emptyDescription: string) {
    return (
      <section>
        <h2 className="mb-3 text-sm font-medium">{title}</h2>
        <QmsPreviewTable
          title={title}
          columns={columns}
          rows={rows}
          loading={query.isLoading}
          emptyTitle={emptyTitle}
          emptyDescription={emptyDescription}
        />
      </section>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm text-muted">
          Start with the initial information. After preparing the reagent, return here to complete
          the QC results, download the report, and upload the signed copy.
        </p>
        <div className="flex flex-wrap gap-2">
          <QmsViewButton
            name={form.name}
            onView={(preview) => viewQmsFormTemplate(form.code, preview)}
          />
          {query.isError || query.isLoading ? (
            <Button type="button" disabled>
              Start new BMR
            </Button>
          ) : (
            <Button asChild>
              <Link href={`${formPath(form.code)}?new=1`}>Start new BMR</Link>
            </Button>
          )}
        </div>
      </div>
      {query.isError ? (
        <ErrorMessage message={apiErrorMessage(query.error, 'Unable to load BMR records.')} />
      ) : (
        <>
          {section(
            'Processing BMRs',
            records.filter((record) => record.status === 'processing'),
            'No BMRs in processing',
            'Start a new BMR to begin preparing a reagent.',
          )}
          <div className="border-t border-border pt-6">
            {section(
              'Completed BMRs',
              records.filter((record) => record.status === 'completed'),
              'No completed BMRs',
              'BMRs appear here after both phases are completed.',
            )}
          </div>
        </>
      )}
      <Button asChild variant="outline">
        <Link href={`/qms/forms?departmentId=${encodeURIComponent(form.departmentId)}`}>
          Back to forms
        </Link>
      </Button>
    </div>
  );
}

function BmrContent({ form }: { form: QmsFormTemplate }) {
  const searchParams = useSearchParams();
  const id = searchParams.get('bmr');
  const isNew = searchParams.get('new') === '1';

  return (
    <>
      <PageHeader kicker="QMS" title={form.name} />
      <p className="mb-6 text-sm text-muted">
        {form.departmentName} · {form.name} · File ID {form.fileNumber}
      </p>
      {id ? (
        <BmrDetail key={id} id={id} form={form} />
      ) : isNew ? (
        <InitialForm form={form} />
      ) : (
        <BmrOverview form={form} />
      )}
    </>
  );
}

export function QmsBmrPage({ form }: { form: QmsFormTemplate }) {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Loading BMR…</p>}>
      <BmrContent form={form} />
    </Suspense>
  );
}
