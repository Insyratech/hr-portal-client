'use client';

import Link from 'next/link';
import type { FormEvent } from 'react';
import { useMemo, useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DelayedLoadingOverlay } from '@/components/ui/delayed-loading-overlay';
import { apiErrorMessage } from '@/lib/api-error';
import { useToast } from '@/hooks/use-toast';
import { QmsAccessGuard } from '@/features/qms/qms-access-guard';
import { QmsFacilityRosterForm } from '@/features/qms/qms-facility-roster-form';
import { QmsAssayQcPage } from '@/features/qms/qms-assay-qc-page';
import { ASSAY_QC_CODE } from '@/features/qms/qms-assay-qc-types';
import { QmsBmrPage } from '@/features/qms/qms-bmr-page';
import { QmsExperimentPlanningPage } from '@/features/qms/qms-experiment-planning-page';
import { EXPERIMENT_PLANNING_CODE } from '@/features/qms/qms-experiment-planning-types';
import { QmsBatchCoverLetterPage } from '@/features/qms/qms-batch-cover-letter-page';
import { BATCH_COVER_LETTER_CODE } from '@/features/qms/qms-batch-cover-letter-types';
import { QmsBatchIdGenerationPage } from '@/features/qms/qms-batch-id-generation-page';
import { BATCH_ID_GENERATION_CODE } from '@/features/qms/qms-batch-id-generation-types';
import { QmsFileClosureCertificatePage } from '@/features/qms/qms-file-closure-certificate-page';
import { FILE_CLOSURE_CERTIFICATE_CODE } from '@/features/qms/qms-file-closure-certificate-types';
import { QmsTestingConsumablesPage } from '@/features/qms/qms-testing-consumables-page';
import { TESTING_CONSUMABLES_CODE } from '@/features/qms/qms-testing-consumables-types';
import { QmsPgxExtractionPage } from '@/features/qms/qms-pgx-extraction-page';
import { PGX_EXTRACTION_CODE } from '@/features/qms/qms-pgx-extraction-types';
import { QmsPgxManualExtractionPage } from '@/features/qms/qms-pgx-manual-extraction-page';
import { PGX_MANUAL_EXTRACTION_CODE } from '@/features/qms/qms-pgx-manual-extraction-types';
import { QmsDailySampleProcessingPage } from '@/features/qms/qms-daily-sample-processing-page';
import { DAILY_SAMPLE_PROCESSING_CODE } from '@/features/qms/qms-daily-sample-processing-types';
import { CHANGE_CONTROL_CODE } from '@/features/qms/qms-change-control-types';
import { QmsChangeControlPage } from '@/features/qms/qms-change-control-page';
import { isMemorandumForm, QmsMemorandumForm } from '@/features/qms/qms-memorandum-form';
import { isBmrCode } from '@/features/qms/qms-bmr-types';
import {
  QmsReferenceDocumentSelect,
  referenceDocumentPayload,
} from '@/features/qms/qms-reference-document-select';
import { downloadQmsForm, type IssuedQmsForm } from '@/features/qms/download-qms-form';
import { QmsViewButton } from '@/features/qms/qms-view-button';
import { viewQmsFormTemplate } from '@/features/qms/view-qms-document';
import { useGetQmsFormQuery } from '@/store/api/api';
import { useAppSelector } from '@/store/hooks';

const SELECT_CLASS = 'h-10 w-full rounded border border-border bg-background px-3 text-sm';
const STATUS_OPTIONS = ['C', 'NC', 'N/A', 'U'] as const;
const WEEKLY_AREAS = [
  'Supabase database health & configuration',
  'ABM & Jamf device management',
  'Brevo - email services',
  'Cloud services & infrastructure',
  'Google Drive & other storage',
  'GitHub repository & code review',
  'Cursor & AI development tools',
  'APIs & third-party integrations',
  'Automation workflows',
  'Project documentation & SOPs',
] as const;
const MONTHLY_AREAS = ['Website & Application Pages', 'Security & Access Management'] as const;
const IT_MONTHLY_AUDIT_CODE = 'IT_MONTHLY_AUDIT_REPORT';

function defaultWeekLabel(isoDate: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return '';
  const date = new Date(`${isoDate}T00:00:00.000Z`);
  const week = Math.ceil(date.getUTCDate() / 7);
  const month = date.toLocaleString('en-GB', { month: 'long', timeZone: 'UTC' });
  return `Week ${week}, ${month} ${date.getUTCFullYear()}`;
}

function defaultMonthLabel(isoDate: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return '';
  return new Date(`${isoDate}T00:00:00.000Z`).toLocaleString('en-GB', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function QmsFormIssueBody({ code }: { code: string }) {
  const toast = useToast();
  const userName = useAppSelector((state) => state.auth.user?.name ?? '');
  const { data, isLoading, isError } = useGetQmsFormQuery(code, {
    refetchOnMountOrArgChange: true,
  });
  const form = data?.data;
  const [busy, setBusy] = useState(false);
  const [issued, setIssued] = useState<IssuedQmsForm | null>(null);
  const [auditDate, setAuditDate] = useState('');
  const [refId, setRefId] = useState('');
  const weekLabel = useMemo(() => defaultWeekLabel(auditDate), [auditDate]);
  const monthLabel = useMemo(() => defaultMonthLabel(auditDate), [auditDate]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form) return;
    const fields = new FormData(event.currentTarget);
    const body: Record<string, unknown> = {};
    if (form.code !== IT_MONTHLY_AUDIT_CODE) {
      Object.assign(body, referenceDocumentPayload(form, fields));
    }

    if (form.code === 'IT_DAILY_AUDIT_ROSTER') {
      body.dateFrom = String(fields.get('dateFrom') ?? '');
      body.dateTo = String(fields.get('dateTo') ?? '');
      body.auditorName = String(fields.get('auditorName') ?? '');
      body.rows = Array.from({ length: 7 }, (_, index) => ({
        auditDate: String(fields.get(`row-${index}-auditDate`) ?? ''),
        supabaseLogs: String(fields.get(`row-${index}-supabaseLogs`) ?? ''),
        renderLogs: String(fields.get(`row-${index}-renderLogs`) ?? ''),
        vercelLogs: String(fields.get(`row-${index}-vercelLogs`) ?? ''),
        checkedBy: String(fields.get(`row-${index}-checkedBy`) ?? ''),
        verifiedBy: String(fields.get(`row-${index}-verifiedBy`) ?? ''),
      }));
    } else if (form.code === IT_MONTHLY_AUDIT_CODE) {
      body.auditDate = String(fields.get('auditDate') ?? '');
      body.monthLabel = String(fields.get('monthLabel') ?? '');
      body.refId = refId.trim();
      body.checkpoints = MONTHLY_AREAS.map((area, index) => ({
        area,
        status: String(fields.get(`checkpoint-${index}-status`) ?? ''),
        actionTaken: String(fields.get(`checkpoint-${index}-action`) ?? ''),
      }));
      if (!body.refId) {
        toast.error('Enter a Ref ID or choose an approved IT document.');
        return;
      }
      const missingAction = (
        body.checkpoints as Array<{ area: string; status: string; actionTaken: string }>
      ).find((item) => item.status === 'NC' && !item.actionTaken.trim());
      if (missingAction) {
        toast.error(`Record the action taken for ${missingAction.area}.`);
        return;
      }
    } else {
      body.auditDate = String(fields.get('auditDate') ?? '');
      body.weekLabel = String(fields.get('weekLabel') ?? '');
      body.checkpoints = WEEKLY_AREAS.map((area, index) => ({
        area,
        status: String(fields.get(`checkpoint-${index}-status`) ?? ''),
        actionTaken: String(fields.get(`checkpoint-${index}-action`) ?? ''),
      }));
      const missingAction = (
        body.checkpoints as Array<{ area: string; status: string; actionTaken: string }>
      ).find((item) => item.status === 'NC' && !item.actionTaken.trim());
      if (missingAction) {
        toast.error(`Record the action taken for ${missingAction.area}.`);
        return;
      }
    }

    setBusy(true);
    try {
      const result = await downloadQmsForm(form.code, body);
      setIssued(result);
      toast.success(`Downloaded ${result.documentId}.`);
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to download the form.'));
    } finally {
      setBusy(false);
    }
  }

  if (isLoading) return <p className="text-sm text-muted">Loading form…</p>;
  if (isError || !form) return <p className="text-sm">Unable to load this form.</p>;

  if (isBmrCode(form.code)) return <QmsBmrPage form={form} />;
  if (form.code === ASSAY_QC_CODE) return <QmsAssayQcPage form={form} />;
  if (form.code === EXPERIMENT_PLANNING_CODE) return <QmsExperimentPlanningPage form={form} />;
  if (form.code === BATCH_COVER_LETTER_CODE) return <QmsBatchCoverLetterPage form={form} />;
  if (form.code === BATCH_ID_GENERATION_CODE) return <QmsBatchIdGenerationPage form={form} />;
  if (form.code === FILE_CLOSURE_CERTIFICATE_CODE) return <QmsFileClosureCertificatePage form={form} />;
  if (form.code === TESTING_CONSUMABLES_CODE) return <QmsTestingConsumablesPage form={form} />;
  if (form.code === PGX_EXTRACTION_CODE) return <QmsPgxExtractionPage form={form} />;
  if (form.code === PGX_MANUAL_EXTRACTION_CODE) return <QmsPgxManualExtractionPage form={form} />;
  if (form.code === DAILY_SAMPLE_PROCESSING_CODE) return <QmsDailySampleProcessingPage form={form} />;
  if (form.code === CHANGE_CONTROL_CODE) return <QmsChangeControlPage form={form} />;
  if (isMemorandumForm(form.code)) return <QmsMemorandumForm form={form} />;

  if (
    form.code === 'FACILITY_DAILY_AUDIT_ROSTER' ||
    form.code === 'FACILITY_WEEKLY_AUDIT_ROSTER' ||
    form.code === 'QA_QC_WEEKLY_AUDIT_ROSTER'
  ) {
    return <QmsFacilityRosterForm key={form.code} form={form} />;
  }

  const submitHref = issued
    ? `/qms/submissions/new?code=${encodeURIComponent(issued.documentId)}&name=${encodeURIComponent(issued.documentTitle)}&departmentId=${encodeURIComponent(form.departmentId)}`
    : '/qms/submissions/new';

  return (
    <>
      <DelayedLoadingOverlay active={busy} />
      <PageHeader kicker="QMS" title={form.name} />
      <p className="mb-6 max-w-2xl text-sm text-muted">
        File ID {form.fileNumber}. The next document ID, {form.nextDocumentId}, is assigned when you
        download. Sign the downloaded PDF, then submit the signed copy.
      </p>

      <form className="space-y-6" onSubmit={onSubmit}>
        {form.code === IT_MONTHLY_AUDIT_CODE ? null : (
          <QmsReferenceDocumentSelect key={form.code} form={form} />
        )}
        {form.code === 'IT_DAILY_AUDIT_ROSTER' ? (
          <>
            <div className="grid gap-4 md:grid-cols-3">
              <div>
                <Label htmlFor="dateFrom">Date range from</Label>
                <Input id="dateFrom" name="dateFrom" type="date" required />
              </div>
              <div>
                <Label htmlFor="dateTo">Date range to</Label>
                <Input id="dateTo" name="dateTo" type="date" required />
              </div>
              <div>
                <Label htmlFor="auditorName">Auditor</Label>
                <Input id="auditorName" name="auditorName" required defaultValue={userName} />
              </div>
            </div>
            <div className="overflow-x-auto rounded border border-border">
              <table className="w-full min-w-[860px] text-left text-sm">
                <thead className="border-b border-border bg-surface">
                  <tr>
                    <th className="px-3 py-2">S. No.</th>
                    <th className="px-3 py-2">Audit date</th>
                    <th className="px-3 py-2">Supabase DB logs</th>
                    <th className="px-3 py-2">Render logs</th>
                    <th className="px-3 py-2">Vercel logs</th>
                    <th className="px-3 py-2">Checked by</th>
                    <th className="px-3 py-2">Verified by</th>
                  </tr>
                </thead>
                <tbody>
                  {Array.from({ length: 7 }, (_, index) => (
                    <tr key={index} className="border-b border-border">
                      <td className="px-3 py-2">{index + 1}</td>
                      <td className="px-3 py-2">
                        <Input name={`row-${index}-auditDate`} type="date" />
                      </td>
                      {(['supabaseLogs', 'renderLogs', 'vercelLogs'] as const).map((field) => (
                        <td key={field} className="px-3 py-2">
                          <select
                            name={`row-${index}-${field}`}
                            className={SELECT_CLASS}
                            defaultValue=""
                          >
                            <option value=""> </option>
                            {STATUS_OPTIONS.map((status) => (
                              <option key={status} value={status}>
                                {status}
                              </option>
                            ))}
                          </select>
                        </td>
                      ))}
                      <td className="px-3 py-2">
                        <Input name={`row-${index}-checkedBy`} />
                      </td>
                      <td className="px-3 py-2">
                        <Input name={`row-${index}-verifiedBy`} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs text-muted">
              Leave the rows blank if the roster will be filled by hand after download.
            </p>
          </>
        ) : form.code === IT_MONTHLY_AUDIT_CODE ? (
          <>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <Label htmlFor="auditDate">Audit date</Label>
                <Input
                  id="auditDate"
                  name="auditDate"
                  type="date"
                  required
                  value={auditDate}
                  onChange={(event) => setAuditDate(event.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="monthLabel">Month</Label>
                <Input
                  id="monthLabel"
                  name="monthLabel"
                  required
                  defaultValue={monthLabel}
                  key={monthLabel}
                />
              </div>
              <div>
                <Label htmlFor="refIdSelect">Choose Ref ID</Label>
                <select
                  id="refIdSelect"
                  className={SELECT_CLASS}
                  value={
                    (form.referenceDocuments ?? []).some((document) => document.documentId === refId)
                      ? refId
                      : ''
                  }
                  onChange={(event) => setRefId(event.target.value)}
                >
                  <option value="">Select approved IT document</option>
                  {(form.referenceDocuments ?? []).map((document) => (
                    <option key={document.id} value={document.documentId}>
                      {document.documentId} — {document.documentName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <Label htmlFor="refId">Ref ID</Label>
                <Input
                  id="refId"
                  name="refId"
                  required
                  maxLength={200}
                  value={refId}
                  placeholder="Type a Ref ID or choose one above"
                  onChange={(event) => setRefId(event.target.value)}
                />
              </div>
            </div>
            <div className="space-y-3">
              {MONTHLY_AREAS.map((area, index) => (
                <div
                  key={area}
                  className="grid gap-3 rounded border border-border p-3 md:grid-cols-[1fr_120px_1fr]"
                >
                  <p className="self-center text-sm">
                    {index + 1}. {area}
                  </p>
                  <select
                    name={`checkpoint-${index}-status`}
                    className={SELECT_CLASS}
                    required
                    defaultValue=""
                  >
                    <option value="" disabled>
                      Status
                    </option>
                    {STATUS_OPTIONS.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                  <Input name={`checkpoint-${index}-action`} placeholder="Action taken" />
                </div>
              ))}
            </div>
          </>
        ) : (
          <>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <Label htmlFor="auditDate">Audit date</Label>
                <Input
                  id="auditDate"
                  name="auditDate"
                  type="date"
                  required
                  value={auditDate}
                  onChange={(event) => setAuditDate(event.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="weekLabel">Week label</Label>
                <Input
                  id="weekLabel"
                  name="weekLabel"
                  required
                  defaultValue={weekLabel}
                  key={weekLabel}
                />
              </div>
            </div>
            <div className="space-y-3">
              {WEEKLY_AREAS.map((area, index) => (
                <div
                  key={area}
                  className="grid gap-3 rounded border border-border p-3 md:grid-cols-[1fr_120px_1fr]"
                >
                  <p className="self-center text-sm">
                    {index + 1}. {area}
                  </p>
                  <select
                    name={`checkpoint-${index}-status`}
                    className={SELECT_CLASS}
                    required
                    defaultValue=""
                  >
                    <option value="" disabled>
                      Status
                    </option>
                    {STATUS_OPTIONS.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                  <Input name={`checkpoint-${index}-action`} placeholder="Action taken" />
                </div>
              ))}
            </div>
          </>
        )}

        <div className="flex flex-wrap gap-2">
          <QmsViewButton
            name={form.name}
            onView={(preview) => viewQmsFormTemplate(form.code, preview)}
          />
          <Button type="submit" disabled={busy}>
            {busy ? 'Downloading…' : 'Download document'}
          </Button>
          <Button asChild type="button" variant="outline">
            <Link href={`/qms/forms?departmentId=${encodeURIComponent(form.departmentId)}`}>
              Back to forms
            </Link>
          </Button>
        </div>
      </form>

      {issued ? (
        <div className="mt-6 rounded border border-border p-4 text-sm">
          <p>Document ID: {issued.documentId}</p>
          <p>File ID: {issued.fileNumber}</p>
          <p className="mt-2 text-muted">Sign the PDF, then submit the signed copy for review.</p>
          <Button asChild type="button" size="sm" className="mt-3">
            <Link href={submitHref}>Submit signed copy</Link>
          </Button>
        </div>
      ) : null}
    </>
  );
}

export function QmsFormIssuePage({ code }: { code: string }) {
  return (
    <QmsAccessGuard forms>
      <QmsFormIssueBody code={code} />
    </QmsAccessGuard>
  );
}
