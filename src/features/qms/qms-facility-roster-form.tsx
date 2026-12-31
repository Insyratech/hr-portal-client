'use client';

import Link from 'next/link';
import { useMemo, useState, type FormEvent } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { DelayedLoadingOverlay } from '@/components/ui/delayed-loading-overlay';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { downloadQmsForm, type IssuedQmsForm } from '@/features/qms/download-qms-form';
import { QmsViewButton } from '@/features/qms/qms-view-button';
import { viewQmsFormTemplate } from '@/features/qms/view-qms-document';
import {
  QmsReferenceDocumentSelect,
  referenceDocumentPayload,
} from '@/features/qms/qms-reference-document-select';
import { useToast } from '@/hooks/use-toast';
import { apiErrorMessage } from '@/lib/api-error';
import { istTodayUtcDate } from '@/lib/ist-format';
import { useAppSelector } from '@/store/hooks';
import type { QmsFormTemplate } from '@/types/api';

const STATUS_OPTIONS = ['C', 'NC', 'N/A', 'U'] as const;

function iso(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function today(): Date {
  return istTodayUtcDate();
}

function auditDates(period: string, daily: boolean): string[] {
  if (daily) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(period)) return [];
    const start = new Date(`${period}T00:00:00.000Z`);
    if (Number.isNaN(start.getTime()) || start.getUTCDay() !== 1) return [];
    return Array.from({ length: 6 }, (_, index) => {
      const date = new Date(start);
      date.setUTCDate(date.getUTCDate() + index);
      return iso(date);
    });
  }
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(period)) return [];
  const [year, month] = period.split('-').map(Number) as [number, number];
  const dates: string[] = [];
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  for (let day = 1; day <= lastDay; day += 1) {
    const date = new Date(Date.UTC(year, month - 1, day));
    if (date.getUTCDay() === 6) dates.push(iso(date));
  }
  return dates;
}

function displayDate(value: string): string {
  return new Date(`${value}T00:00:00.000Z`).toLocaleDateString('en-GB', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    timeZone: 'UTC',
  });
}

export function QmsFacilityRosterForm({ form }: { form: QmsFormTemplate }) {
  const toast = useToast();
  const userName = useAppSelector((state) => state.auth.user?.name ?? '');
  const daily = form.code === 'FACILITY_DAILY_AUDIT_ROSTER';
  const columns = form.rosterColumns ?? [];
  const [period, setPeriod] = useState(() => {
    const date = today();
    if (!daily) return iso(date).slice(0, 7);
    date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
    return iso(date);
  });
  const [auditor, setAuditor] = useState<string | null>(null);
  const [values, setValues] = useState<Record<string, Record<string, string>>>({});
  const [busy, setBusy] = useState(false);
  const [issued, setIssued] = useState<IssuedQmsForm | null>(null);
  const dates = useMemo(() => auditDates(period, daily), [period, daily]);
  const auditorName = auditor ?? userName;
  const backHref = `/qms/forms?departmentId=${encodeURIComponent(form.departmentId)}`;

  function updateValue(date: string, key: string, value: string) {
    setValues((current) => ({
      ...current,
      [date]: { ...current[date], [key]: value },
    }));
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (dates.length === 0) {
      toast.error(daily ? 'Select a Monday for the daily audit roster.' : 'Select an audit month.');
      return;
    }
    if (!auditorName.trim()) {
      toast.error('Auditor is required.');
      return;
    }
    setBusy(true);
    try {
      const fields = new FormData(event.currentTarget);
      const result = await downloadQmsForm(form.code, {
        ...referenceDocumentPayload(form, fields),
        ...(daily ? { dateFrom: period } : { month: period }),
        auditorName: auditorName.trim(),
        rows: dates.map((auditDate) => ({
          auditDate,
          values: values[auditDate] ?? {},
        })),
      });
      setIssued(result);
      toast.success(`Downloaded ${result.documentId}.`);
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to download the form.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <DelayedLoadingOverlay active={busy} />
      <PageHeader kicker="QMS" title={form.name} />
      <div className="mb-6 space-y-2 text-sm leading-6 text-muted">
        <p>
          {form.departmentName} · File ID {form.fileNumber} · Next document ID {form.nextDocumentId}
        </p>
        <p>
          {daily
            ? 'Download this roster on Monday, record the daily audit from Monday to Saturday, and upload the completed copy at the end of the week.'
            : 'Conduct one audit on each Saturday of the selected month. This roster includes every Saturday in that month.'}
        </p>
      </div>

      <form className="space-y-6" onSubmit={submit}>
        <QmsReferenceDocumentSelect form={form} />
        <div className="grid gap-5 rounded border border-border p-5 md:grid-cols-2">
          <div>
            <Label htmlFor="facility-audit-period">
              {daily ? 'Week starting Monday' : 'Month'}
            </Label>
            <Input
              id="facility-audit-period"
              type={daily ? 'date' : 'month'}
              required
              value={period}
              onChange={(event) => setPeriod(event.target.value)}
            />
            {daily && period && dates.length === 0 ? (
              <p role="alert" className="mt-2 text-sm text-red-500">
                Select a Monday.
              </p>
            ) : null}
          </div>
          <div>
            <Label htmlFor="facility-auditor">Auditor</Label>
            <Input
              id="facility-auditor"
              required
              maxLength={120}
              value={auditorName}
              onChange={(event) => setAuditor(event.target.value)}
            />
          </div>
        </div>

        <section>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-medium">Audit entries</h2>
            {dates.length > 0 ? (
              <p className="text-sm text-muted">
                {daily
                  ? `${displayDate(dates[0]!)} ${dates[0]!.slice(0, 4)} – ${displayDate(dates[dates.length - 1]!)} ${dates[dates.length - 1]!.slice(0, 4)}`
                  : new Date(`${period}-01T00:00:00.000Z`).toLocaleDateString('en-GB', {
                      month: 'long',
                      year: 'numeric',
                      timeZone: 'UTC',
                    })}
              </p>
            ) : null}
          </div>
          <div className="overflow-x-auto rounded border border-border bg-background shadow-card">
            <table className="w-full min-w-[960px] text-left text-sm">
              <thead className="border-b border-border bg-surface">
                <tr>
                  <th scope="col" className="whitespace-nowrap px-2 py-3 font-medium">
                    S. No.
                  </th>
                  <th scope="col" className="px-2 py-3 font-medium">
                    Audit date
                  </th>
                  {columns.map((column) => (
                    <th
                      key={column.key}
                      scope="col"
                      className="min-w-20 px-2 py-3 align-bottom font-medium leading-5"
                    >
                      {column.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {dates.map((date, index) => (
                  <tr key={date} className="border-b border-border last:border-b-0">
                    <td className="px-2 py-3">{index + 1}</td>
                    <td className="whitespace-nowrap px-2 py-3">{displayDate(date)}</td>
                    {columns.map((column) => {
                      const value = values[date]?.[column.key] ?? '';
                      const label = `${column.label}, ${displayDate(date)}`;
                      return (
                        <td key={column.key} className="px-2 py-3 align-top">
                          {column.kind === 'status' ? (
                            <select
                              aria-label={label}
                              className="h-10 w-full min-w-16 rounded border border-border bg-background px-2 text-sm"
                              value={value}
                              onChange={(event) =>
                                updateValue(date, column.key, event.target.value)
                              }
                            >
                              <option value="">—</option>
                              {STATUS_OPTIONS.map((status) => (
                                <option key={status} value={status}>
                                  {status}
                                </option>
                              ))}
                            </select>
                          ) : column.key === 'observations' || column.key === 'remarks' ? (
                            <textarea
                              aria-label={label}
                              className="min-h-10 w-full min-w-36 rounded border border-border bg-background px-3 py-2 text-sm"
                              rows={2}
                              maxLength={column.key === 'remarks' ? 120 : 300}
                              value={value}
                              onChange={(event) =>
                                updateValue(date, column.key, event.target.value)
                              }
                            />
                          ) : (
                            <Input
                              aria-label={label}
                              type={column.kind === 'date' ? 'date' : 'text'}
                              className={column.kind === 'date' ? 'min-w-40' : 'min-w-24'}
                              maxLength={column.kind === 'text' ? 60 : undefined}
                              value={value}
                              onChange={(event) =>
                                updateValue(date, column.key, event.target.value)
                              }
                            />
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
                {dates.length === 0 ? (
                  <tr>
                    <td colSpan={columns.length + 2} className="px-4 py-10 text-center text-muted">
                      {daily
                        ? 'Select a Monday to see the audit dates.'
                        : 'Select a month to see its Saturdays.'}
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
          <div className="mt-3 space-y-1 text-xs leading-5 text-muted">
            <p>
              C = Compliant | NC = {daily ? 'Non-conformity' : 'Non-compliant'} | N/A = Not
              applicable | U = Not checked
            </p>
            <p>
              Leave the audit entries blank if the roster will be filled by hand after download.
            </p>
          </div>
        </section>

        <div className="flex flex-wrap gap-3">
          <Button
            type="submit"
            disabled={busy || dates.length === 0}
          >
            {busy ? 'Downloading…' : 'Download document'}
          </Button>
          <QmsViewButton
            name={form.name}
            onView={(preview) => viewQmsFormTemplate(form.code, preview)}
          />
          <Button asChild type="button" variant="outline">
            <Link href={backHref}>Back to forms</Link>
          </Button>
        </div>
      </form>

      {issued ? (
        <div className="mt-6 space-y-2 rounded border border-border p-5 text-sm">
          <p>Document ID: {issued.documentId}</p>
          <p>File ID: {issued.fileNumber}</p>
          <p className="text-muted">
            {daily
              ? 'Complete and sign the roster, then upload a photo or PDF at the end of the week.'
              : 'Complete and sign the roster, then upload a photo or PDF.'}
          </p>
          <Button asChild type="button" size="sm" className="mt-3">
            <Link href={`${backHref}&uploadDocument=${encodeURIComponent(issued.documentId)}`}>
              Upload completed audit
            </Link>
          </Button>
        </div>
      ) : null}
    </>
  );
}
