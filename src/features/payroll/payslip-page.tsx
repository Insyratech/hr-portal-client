'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { PageLoading } from '@/components/ui/page-loading';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { StatusMessage } from '@/components/ui/status-message';
import {
  downloadAnySalarySlipPdf,
  printAnySalarySlip,
  salarySlipDocumentComponent,
} from '@/features/payroll/salary-slip-render';
import { apiErrorMessage } from '@/lib/api-error';
import { useGetPayslipQuery } from '@/store/api/api';
import { useToast } from '@/hooks/use-toast';
import type { SalarySlip } from '@/types/api';

type SlipViewMode = 'legacy' | 'new_regime';

export function PayslipPage({
  slipId,
  backHref,
  backLabel,
}: {
  slipId: string;
  backHref: string;
  backLabel: string;
}) {
  const { data, isLoading, isError, error } = useGetPayslipQuery(slipId);
  const detail = data?.data;
  const toast = useToast();
  const [downloading, setDownloading] = useState(false);
  const [viewMode, setViewMode] = useState<SlipViewMode | null>(null);

  useEffect(() => {
    setViewMode(null);
  }, [slipId]);

  const dualFormatAvailable = Boolean(detail?.dualFormatAvailable && detail.newRegimeSlip);
  const chosenMode: SlipViewMode | null = dualFormatAvailable
    ? viewMode
    : detail?.slip
      ? detail.slip.slipFormat === 'new_regime'
        ? 'new_regime'
        : 'legacy'
      : null;

  const activeSlip: SalarySlip | null = useMemo(() => {
    if (!detail?.slip) return null;
    if (!dualFormatAvailable) return detail.slip;
    if (chosenMode === 'new_regime') return detail.newRegimeSlip;
    if (chosenMode === 'legacy') return detail.slip;
    return null;
  }, [detail, dualFormatAvailable, chosenMode]);

  const Document = activeSlip ? salarySlipDocumentComponent(activeSlip) : null;

  function onPrint() {
    if (!activeSlip) return;
    const opened = printAnySalarySlip(activeSlip);
    if (!opened) {
      toast.error('Allow pop-ups to print the salary slip.');
    }
  }

  async function onDownload() {
    if (!activeSlip || downloading) return;
    setDownloading(true);
    try {
      await downloadAnySalarySlipPdf(activeSlip);
      toast.success('Salary slip PDF downloaded.');
    } catch {
      toast.error('Unable to download the salary slip PDF.');
    } finally {
      setDownloading(false);
    }
  }

  return (
    <>
      <PageHeader kicker="Payroll" title="Salary slip" />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link href={backHref} className="text-sm text-muted hover:text-foreground">
          {backLabel}
        </Link>
        {activeSlip ? (
          <div className="flex flex-wrap gap-2">
            {dualFormatAvailable ? (
              <div className="flex overflow-hidden rounded border border-border">
                <button
                  type="button"
                  className={[
                    'px-3 py-1.5 text-sm',
                    chosenMode === 'legacy' ? 'bg-foreground text-background' : 'text-muted hover:text-foreground',
                  ].join(' ')}
                  onClick={() => setViewMode('legacy')}
                >
                  Old format
                </button>
                <button
                  type="button"
                  className={[
                    'px-3 py-1.5 text-sm',
                    chosenMode === 'new_regime' ? 'bg-foreground text-background' : 'text-muted hover:text-foreground',
                  ].join(' ')}
                  onClick={() => setViewMode('new_regime')}
                >
                  New format
                </button>
              </div>
            ) : null}
            <Button type="button" variant="outline" size="sm" onClick={onPrint}>
              Print
            </Button>
            <Button type="button" variant="outline" size="sm" loading={downloading} onClick={() => void onDownload()}>
              {downloading ? 'Downloading' : 'Download PDF'}
            </Button>
          </div>
        ) : null}
      </div>
      {isLoading ? <PageLoading compact message="Loading slip…" /> : null}
      {isError ? <StatusMessage tone="danger">{apiErrorMessage(error, 'Unable to load this slip.')}</StatusMessage> : null}
      {detail && dualFormatAvailable && !chosenMode ? (
        <div className="mx-auto max-w-lg space-y-4 rounded border border-border bg-background p-6">
          <h2 className="text-base font-medium">Choose payslip format</h2>
          <p className="text-sm text-muted">
            {detail.slip.monthLabel} was published in the old layout. You can also open the new-regime
            layout (Option A). The published old slip is unchanged.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button type="button" variant="outline" onClick={() => setViewMode('legacy')}>
              Old format
            </Button>
            <Button type="button" onClick={() => setViewMode('new_regime')}>
              New format
            </Button>
          </div>
        </div>
      ) : null}
      {activeSlip && Document ? <Document slip={activeSlip} /> : null}
    </>
  );
}
