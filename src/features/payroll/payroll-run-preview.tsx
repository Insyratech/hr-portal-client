'use client';

import { useEffect, useMemo, useState } from 'react';
import { PageLoading } from '@/components/ui/page-loading';
import Link from 'next/link';
import { DataTable, type DataTableColumn } from '@/components/dashboard/data-table';
import { StatusBadge } from '@/components/dashboard/status-badge';
import { PageHeader } from '@/components/layout/page-header';
import { Meta } from '@/components/layout/meta';
import { Button } from '@/components/ui/button';
import { StatusMessage } from '@/components/ui/status-message';
import { useToast } from '@/hooks/use-toast';
import { apiErrorMessage } from '@/lib/api-error';
import { formatInr } from '@/features/payroll/format';
import { downloadAnySalarySlipPdf, printAnySalarySlip } from '@/features/payroll/salary-slip-render';
import type { SalarySlip } from '@/types/api';
import { useGetPayrollRunQuery, usePublishPayrollMutation } from '@/store/api/api';

function runStatusTone(status: string): 'approved' | 'pending' | 'rejected' {
  if (status === 'PUBLISHED') return 'approved';
  if (status === 'PARTIALLY_PUBLISHED' || status === 'CALCULATED') return 'pending';
  return 'rejected';
}

export function PayrollRunPreview({
  runId,
  listHref,
  slipHref,
  canManage,
  backLabel = 'Back to payroll',
}: {
  runId: string;
  listHref: string;
  slipHref: (slipId: string) => string;
  canManage: boolean;
  backLabel?: string;
}) {
  const { data, isLoading, isError, error } = useGetPayrollRunQuery(runId);
  const [publish, { isLoading: publishing }] = usePublishPayrollMutation();
  const [company, setCompany] = useState('all');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const toast = useToast();
  const bundle = data?.data;
  const slips = useMemo(() => {
    const rows = bundle?.slips ?? [];
    if (company === 'all') return rows;
    return rows.filter((row) => row.companyName === company);
  }, [bundle, company]);

  const unpublishedVisible = useMemo(
    () => slips.filter((row) => !row.published),
    [slips],
  );
  const allVisibleSelected =
    unpublishedVisible.length > 0 && unpublishedVisible.every((row) => selectedIds.has(row.id));
  const canPublish =
    canManage &&
    (bundle?.run.status === 'CALCULATED' || bundle?.run.status === 'PARTIALLY_PUBLISHED') &&
    (bundle?.slips.some((row) => !row.published) ?? false);

  useEffect(() => {
    setSelectedIds(new Set());
  }, [runId, company, bundle?.run.status, bundle?.slips.length]);

  function toggleOne(id: string, published: boolean) {
    if (published) return;
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAllVisible() {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (allVisibleSelected) {
        for (const row of unpublishedVisible) next.delete(row.id);
      } else {
        for (const row of unpublishedVisible) next.add(row.id);
      }
      return next;
    });
  }

  async function onPublish() {
    const slipIds = [...selectedIds];
    if (slipIds.length === 0) {
      toast.error('Select at least one unpublished slip to publish.');
      return;
    }
    try {
      await publish({ id: runId, slipIds }).unwrap();
      setSelectedIds(new Set());
      toast.success(
        slipIds.length === 1
          ? '1 payslip published.'
          : `${slipIds.length} payslips published.`,
      );
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to publish payroll.'));
    }
  }

  function onPrint(slip: SalarySlip) {
    const opened = printAnySalarySlip(slip);
    if (!opened) {
      toast.error('Allow pop-ups to print the salary slip.');
    }
  }

  async function onDownload(slip: SalarySlip) {
    if (downloadingId) return;
    setDownloadingId(slip.id);
    try {
      await downloadAnySalarySlipPdf(slip);
      toast.success('Salary slip PDF downloaded.');
    } catch {
      toast.error('Unable to download the salary slip PDF.');
    } finally {
      setDownloadingId(null);
    }
  }

  const columns: DataTableColumn<SalarySlip>[] = [];
  if (canPublish) {
    columns.push({
      id: 'select',
      header: 'Select',
      cell: (row) =>
        row.published ? (
          <span className="text-muted">—</span>
        ) : (
          <input
            type="checkbox"
            className="h-4 w-4 accent-foreground"
            checked={selectedIds.has(row.id)}
            aria-label={`Select ${row.employeeName}`}
            onChange={() => toggleOne(row.id, row.published)}
          />
        ),
    });
  }
  columns.push(
    { id: 'name', header: 'Name', cell: (row) => row.employeeName },
    { id: 'code', header: 'ID', cell: (row) => row.employeeCode },
    { id: 'company', header: 'Company', cell: (row) => row.companyName },
    {
      id: 'working',
      header: 'Working days',
      cell: (row) => String(row.workingDays ?? row.calendarDays),
    },
    { id: 'lop', header: 'LOP days', cell: (row) => String(row.lopDays) },
    { id: 'salary', header: 'Gross pay', cell: (row) => formatInr(row.gross) },
    { id: 'net', header: 'Net pay', cell: (row) => formatInr(row.net) },
    {
      id: 'status',
      header: 'Status',
      cell: (row) => (
        <StatusBadge
          status={row.published ? 'approved' : 'pending'}
          label={row.published ? 'Published' : 'Not published'}
        />
      ),
    },
    {
      id: 'actions',
      header: 'Actions',
      cell: (row) => (
        <div className="flex flex-wrap items-center gap-2">
          <Link href={slipHref(row.id)} className="text-sm text-muted hover:text-foreground">
            View
          </Link>
          <button
            type="button"
            className="text-sm text-muted hover:text-foreground"
            onClick={() => onPrint(row)}
          >
            Print
          </button>
          <button
            type="button"
            className="text-sm text-muted hover:text-foreground disabled:opacity-50"
            disabled={downloadingId === row.id}
            onClick={() => void onDownload(row)}
          >
            {downloadingId === row.id ? 'Downloading…' : 'Download'}
          </button>
        </div>
      ),
    },
  );

  return (
    <>
      <PageHeader kicker="Payroll" title={bundle ? bundle.run.period : 'Run'} />
      <p className="mb-8">
        <Link href={listHref} className="text-sm text-muted hover:text-foreground">
          {backLabel}
        </Link>
      </p>
      {isLoading ? <PageLoading compact message="Loading slips…" /> : null}
      {isError ? <StatusMessage tone="danger">{apiErrorMessage(error, 'Unable to load this run.')}</StatusMessage> : null}
      {bundle ? (
        <div className="space-y-6">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge
                status={runStatusTone(bundle.run.status)}
                label={bundle.run.status.replaceAll('_', ' ')}
              />
              <span className="text-sm text-muted">
                Format:{' '}
                {bundle.run.slipFormat === 'new_regime'
                  ? 'New regime (portrait)'
                  : 'Legacy (landscape)'}
              </span>
            </div>
            {canPublish ? (
              <Button type="button" disabled={publishing || selectedIds.size === 0} onClick={() => void onPublish()}>
                {publishing
                  ? 'Publishing…'
                  : selectedIds.size > 0
                    ? `Publish selected (${selectedIds.size})`
                    : 'Publish selected'}
              </Button>
            ) : null}
          </div>
          {bundle.skipped && bundle.skipped.length > 0 ? (
            <StatusMessage tone="danger">
              {`Skipped ${bundle.skipped.length} employee${bundle.skipped.length === 1 ? '' : 's'} (no company or compensation).`}
            </StatusMessage>
          ) : null}
          <div>
            <Meta className="mb-2">Company</Meta>
            <select
              className="h-10 border border-border bg-background px-3 text-sm"
              value={company}
              onChange={(event) => setCompany(event.target.value)}
            >
              <option value="all">All companies</option>
              {bundle.companies.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>
          {canPublish && unpublishedVisible.length > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted">
                Select slips to publish. Held employees stay Not published until you publish them later.
              </p>
              <label className="flex items-center gap-2 text-sm text-muted">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-foreground"
                  checked={allVisibleSelected}
                  onChange={toggleAllVisible}
                />
                Select all unpublished ({unpublishedVisible.length})
              </label>
            </div>
          ) : null}
          <DataTable
            columns={columns}
            rows={slips}
            emptyTitle="No slips"
            emptyDescription="Calculate payroll to generate slips."
          />
        </div>
      ) : null}
    </>
  );
}
