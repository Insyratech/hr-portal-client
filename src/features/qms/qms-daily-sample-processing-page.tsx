'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState, type ReactNode } from 'react';
import type { DataTableColumn } from '@/components/dashboard/data-table';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { apiErrorMessage } from '@/lib/api-error';
import { formatIstDateTime } from '@/lib/ist-format';
import {
  useCompleteQmsDailySampleProcessingMutation,
  useGetQmsDailySampleProcessingListQuery,
  useGetQmsDailySampleProcessingLookupsQuery,
  useGetQmsDailySampleProcessingQuery,
  useSaveQmsDailySampleProcessingMutation,
  useStartQmsDailySampleProcessingMutation,
} from '@/store/api/api';
import type { QmsFormTemplate } from '@/types/api';
import { downloadQmsDailySampleProcessing } from './download-qms-form';
import { QmsPreviewTable } from './qms-preview-table';
import { QmsViewButton } from './qms-view-button';
import { UploadCompletedAudit } from './qms-uploaded-documents';
import { viewQmsDailySampleProcessingReport, viewQmsFormTemplate } from './view-qms-document';
import {
  DAILY_SAMPLE_PROCESSING_CODE,
  DAILY_SAMPLE_PROCESSING_MAX_BATCH_ROWS,
  DAILY_SAMPLE_PROCESSING_MAX_FAILURE_ROWS,
  DAILY_SAMPLE_PROCESSING_MAX_SAMPLE_ROWS,
  DAILY_SAMPLE_PROCESSING_STATUSES,
  emptyDailySampleProcessingBatchRow,
  emptyDailySampleProcessingFailureRow,
  emptyDailySampleProcessingSampleRow,
  summaryLabel,
  type DailySampleProcessingLookups,
  type DailySampleProcessingPayload,
  type DailySampleProcessingRecord,
} from './qms-daily-sample-processing-types';

const BASE_PATH = `/qms/forms/${DAILY_SAMPLE_PROCESSING_CODE}`;
const SELECT_CLASS = 'h-10 w-full rounded border border-border bg-background px-3 text-sm';

function recordPath(id: string) {
  return `${BASE_PATH}?record=${encodeURIComponent(id)}`;
}

function statusLabel(record: DailySampleProcessingRecord) {
  if (record.status === 'draft') return 'Draft';
  return record.uploaded ? 'Signed copy uploaded' : 'Awaiting signed copy';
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

function sameValue(left: unknown, right: unknown) {
  return JSON.stringify(left) === JSON.stringify(right);
}

function Field({
  id,
  label,
  children,
}: {
  id: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0">
      <Label htmlFor={id} className="normal-case tracking-normal text-sm">
        {label}
      </Label>
      {children}
    </div>
  );
}

function DailySampleProcessingOverview({ form }: { form: QmsFormTemplate }) {
  const toast = useToast();
  const router = useRouter();
  const query = useGetQmsDailySampleProcessingListQuery(undefined, { refetchOnMountOrArgChange: true });
  const [start, startState] = useStartQmsDailySampleProcessingMutation();
  const records = query.data?.data.records ?? [];

  async function startDraft() {
    try {
      const result = await start().unwrap();
      router.push(recordPath(result.data.id));
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to start the daily sample processing report.'));
    }
  }

  const columns: DataTableColumn<DailySampleProcessingRecord>[] = [
    { id: 'documentId', header: 'Document ID', cell: (row) => row.documentId },
    { id: 'processedOn', header: 'Processed on', cell: (row) => row.payload.processedOn || '—' },
    { id: 'refId', header: 'Ref ID', cell: (row) => row.payload.refId || '—' },
    { id: 'status', header: 'Status', cell: (row) => statusLabel(row) },
    { id: 'updated', header: 'Updated', cell: (row) => formatIstDateTime(row.updatedAt) },
    {
      id: 'open',
      header: 'Open',
      cell: (row) => (
        <Button asChild size="sm" variant="outline">
          <Link href={recordPath(row.id)}>{row.status === 'draft' ? 'Continue' : 'Open'}</Link>
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm text-muted">
          Start the daily sample processing report, save the draft, and close it at any time. Only you
          can see your drafts. Complete the report to issue the Document ID, then download and upload
          the signed copy.
        </p>
        <div className="flex flex-wrap gap-2">
          <QmsViewButton
            name={form.name}
            onView={(preview) => viewQmsFormTemplate(form.code, preview)}
          />
          <Button type="button" onClick={() => void startDraft()} disabled={startState.isLoading}>
            {startState.isLoading ? 'Starting…' : 'Start report'}
          </Button>
        </div>
      </div>
      {query.isError ? (
        <p className="text-sm">
          {apiErrorMessage(query.error, 'Unable to load daily sample processing reports.')}
        </p>
      ) : null}
      <QmsPreviewTable
        title="Daily sample processing reports"
        columns={columns}
        rows={records}
        loading={query.isLoading}
        emptyTitle="No daily sample processing reports yet"
        emptyDescription="Completed daily sample processing reports will appear here."
      />
    </div>
  );
}

function DailySampleProcessingForm({
  payload,
  lookups,
  readOnly,
  onChange,
}: {
  payload: DailySampleProcessingPayload;
  lookups: DailySampleProcessingLookups;
  readOnly: boolean;
  onChange: (payload: DailySampleProcessingPayload) => void;
}) {
  const selectedReference = lookups.references.some((item) => item.fileNumber === payload.refId)
    ? payload.refId
    : '';

  function patch(partial: Partial<DailySampleProcessingPayload>) {
    onChange({ ...payload, ...partial });
  }

  function employeeDesignation(name: string, current: string) {
    return lookups.employees.find((item) => item.name === name)?.designation || current;
  }

  return (
    <div className="space-y-6">
      <Section
        title="Report details"
        description="Type a Ref ID or choose an existing Testing or Sample Management File ID. The processed-on date is the day the samples were run."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="refIdSelect" label="Choose Ref ID">
            <select
              id="refIdSelect"
              className={SELECT_CLASS}
              disabled={readOnly}
              value={selectedReference}
              onChange={(event) => patch({ refId: event.target.value })}
            >
              <option value="">Select a File ID</option>
              {lookups.references.map((item) => (
                <option key={item.fileNumber} value={item.fileNumber}>
                  {item.fileNumber} — {item.fileName}
                </option>
              ))}
            </select>
          </Field>
          <Field id="refId" label="Ref ID">
            <Input
              id="refId"
              value={payload.refId}
              readOnly={readOnly}
              maxLength={80}
              placeholder="Type a Ref ID or choose one above"
              onChange={(event) => patch({ refId: event.target.value })}
            />
          </Field>
          <Field id="processedOn" label="Samples processed on">
            <Input
              id="processedOn"
              type="date"
              value={payload.processedOn}
              readOnly={readOnly}
              onChange={(event) => patch({ processedOn: event.target.value })}
            />
          </Field>
          <Field id="reportDate" label="Date">
            <Input
              id="reportDate"
              type="date"
              value={payload.reportDate}
              readOnly={readOnly}
              onChange={(event) => patch({ reportDate: event.target.value })}
            />
          </Field>
        </div>
      </Section>

      <Section title="Batch wise sample details">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[52rem] border-collapse text-sm">
            <thead>
              <tr className="border-b border-border text-left">
                <th className="px-2 py-2 font-medium">DNA Extraction Batch</th>
                <th className="px-2 py-2 font-medium">Genotyping Batch</th>
                <th className="px-2 py-2 font-medium">Sample ID</th>
                <th className="px-2 py-2 font-medium">Test Requested</th>
                <th className="px-2 py-2 font-medium">Assay</th>
              </tr>
            </thead>
            <tbody>
              {payload.batchRows.map((row, index) => (
                <tr key={`batch-${index}`} className="border-b border-border align-top">
                  <td className="px-2 py-2">
                    <Input
                      value={row.dnaExtractionBatch}
                      readOnly={readOnly}
                      maxLength={80}
                      onChange={(event) => {
                        const batchRows = [...payload.batchRows];
                        batchRows[index] = { ...row, dnaExtractionBatch: event.target.value };
                        patch({ batchRows });
                      }}
                    />
                  </td>
                  <td className="px-2 py-2">
                    <Input
                      value={row.genotypingBatch}
                      readOnly={readOnly}
                      maxLength={80}
                      onChange={(event) => {
                        const batchRows = [...payload.batchRows];
                        batchRows[index] = { ...row, genotypingBatch: event.target.value };
                        patch({ batchRows });
                      }}
                    />
                  </td>
                  <td className="px-2 py-2">
                    <Input
                      value={row.sampleId}
                      readOnly={readOnly}
                      maxLength={80}
                      onChange={(event) => {
                        const batchRows = [...payload.batchRows];
                        batchRows[index] = { ...row, sampleId: event.target.value };
                        patch({ batchRows });
                      }}
                    />
                  </td>
                  <td className="px-2 py-2">
                    <Input
                      value={row.testRequested}
                      readOnly={readOnly}
                      maxLength={120}
                      onChange={(event) => {
                        const batchRows = [...payload.batchRows];
                        batchRows[index] = { ...row, testRequested: event.target.value };
                        patch({ batchRows });
                      }}
                    />
                  </td>
                  <td className="px-2 py-2">
                    <Input
                      value={row.assay}
                      readOnly={readOnly}
                      maxLength={80}
                      onChange={(event) => {
                        const batchRows = [...payload.batchRows];
                        batchRows[index] = { ...row, assay: event.target.value };
                        patch({ batchRows });
                      }}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!readOnly ? (
          <div className="flex flex-wrap gap-2">
            {payload.batchRows.length < DAILY_SAMPLE_PROCESSING_MAX_BATCH_ROWS ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => patch({ batchRows: [...payload.batchRows, emptyDailySampleProcessingBatchRow()] })}
              >
                Add sample row
              </Button>
            ) : null}
            {payload.batchRows.length > 1 ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => patch({ batchRows: payload.batchRows.slice(0, -1) })}
              >
                Remove last row
              </Button>
            ) : null}
          </div>
        ) : null}
      </Section>

      <Section title="Summary">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[40rem] border-collapse text-sm">
            <thead>
              <tr className="border-b border-border text-left">
                <th className="px-2 py-2 font-medium">S. No.</th>
                <th className="px-2 py-2 font-medium">Sample Status</th>
                <th className="px-2 py-2 font-medium">Number of Samples</th>
                <th className="px-2 py-2 font-medium">Remarks (if any)</th>
              </tr>
            </thead>
            <tbody>
              {payload.summaryRows.map((row, index) => (
                <tr key={row.key} className="border-b border-border align-top">
                  <td className="px-2 py-2">{index + 1}</td>
                  <td className="px-2 py-2">{summaryLabel(row.key)}</td>
                  <td className="px-2 py-2">
                    <Input
                      value={row.count}
                      readOnly={readOnly}
                      inputMode="numeric"
                      maxLength={8}
                      onChange={(event) => {
                        const summaryRows = [...payload.summaryRows];
                        summaryRows[index] = { ...row, count: event.target.value };
                        patch({ summaryRows });
                      }}
                    />
                  </td>
                  <td className="px-2 py-2">
                    <Input
                      value={row.remarks}
                      readOnly={readOnly}
                      maxLength={160}
                      onChange={(event) => {
                        const summaryRows = [...payload.summaryRows];
                        summaryRows[index] = { ...row, remarks: event.target.value };
                        patch({ summaryRows });
                      }}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="Sample wise details">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[36rem] border-collapse text-sm">
            <thead>
              <tr className="border-b border-border text-left">
                <th className="px-2 py-2 font-medium">Sl. No.</th>
                <th className="px-2 py-2 font-medium">Sample ID</th>
                <th className="px-2 py-2 font-medium">Assay Processed</th>
                <th className="px-2 py-2 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {payload.sampleRows.map((row, index) => (
                <tr key={`sample-${index}`} className="border-b border-border align-top">
                  <td className="px-2 py-2">{index + 1}</td>
                  <td className="px-2 py-2">
                    <Input
                      value={row.sampleId}
                      readOnly={readOnly}
                      maxLength={80}
                      onChange={(event) => {
                        const sampleRows = [...payload.sampleRows];
                        sampleRows[index] = { ...row, sampleId: event.target.value };
                        patch({ sampleRows });
                      }}
                    />
                  </td>
                  <td className="px-2 py-2">
                    <Input
                      value={row.assayProcessed}
                      readOnly={readOnly}
                      maxLength={80}
                      onChange={(event) => {
                        const sampleRows = [...payload.sampleRows];
                        sampleRows[index] = { ...row, assayProcessed: event.target.value };
                        patch({ sampleRows });
                      }}
                    />
                  </td>
                  <td className="px-2 py-2">
                    <select
                      className={SELECT_CLASS}
                      disabled={readOnly}
                      value={row.status}
                      onChange={(event) => {
                        const sampleRows = [...payload.sampleRows];
                        sampleRows[index] = {
                          ...row,
                          status: event.target.value as DailySampleProcessingPayload['sampleRows'][number]['status'],
                        };
                        patch({ sampleRows });
                      }}
                    >
                      <option value="">Select status</option>
                      {DAILY_SAMPLE_PROCESSING_STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!readOnly ? (
          <div className="flex flex-wrap gap-2">
            {payload.sampleRows.length < DAILY_SAMPLE_PROCESSING_MAX_SAMPLE_ROWS ? (
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  patch({ sampleRows: [...payload.sampleRows, emptyDailySampleProcessingSampleRow()] })
                }
              >
                Add sample row
              </Button>
            ) : null}
            {payload.sampleRows.length > 1 ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => patch({ sampleRows: payload.sampleRows.slice(0, -1) })}
              >
                Remove last row
              </Button>
            ) : null}
          </div>
        ) : null}
      </Section>

      <Section title="Assay wise processing details">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[44rem] border-collapse text-sm">
            <thead>
              <tr className="border-b border-border text-left">
                <th className="px-2 py-2 font-medium">Assay Name</th>
                <th className="px-2 py-2 font-medium">No. of Samples Processed</th>
                <th className="px-2 py-2 font-medium">No. of Samples Successful</th>
                <th className="px-2 py-2 font-medium">No. of Samples Failed</th>
                <th className="px-2 py-2 font-medium">No. of Samples Repeated</th>
              </tr>
            </thead>
            <tbody>
              {payload.assayRows.map((row, index) => (
                <tr key={row.assay} className="border-b border-border align-top">
                  <td className="px-2 py-2">{row.assay}</td>
                  {(['processed', 'successful', 'failed', 'repeated'] as const).map((field) => (
                    <td key={field} className="px-2 py-2">
                      <Input
                        value={row[field]}
                        readOnly={readOnly}
                        inputMode="numeric"
                        maxLength={8}
                        onChange={(event) => {
                          const assayRows = [...payload.assayRows];
                          assayRows[index] = { ...row, [field]: event.target.value };
                          patch({ assayRows });
                        }}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="Failure / repeat details">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[48rem] border-collapse text-sm">
            <thead>
              <tr className="border-b border-border text-left">
                <th className="px-2 py-2 font-medium">Sample ID</th>
                <th className="px-2 py-2 font-medium">Assay</th>
                <th className="px-2 py-2 font-medium">Reason for Failure / Repeat</th>
                <th className="px-2 py-2 font-medium">Action Taken</th>
              </tr>
            </thead>
            <tbody>
              {payload.failureRows.map((row, index) => (
                <tr key={`failure-${index}`} className="border-b border-border align-top">
                  <td className="px-2 py-2">
                    <Input
                      value={row.sampleId}
                      readOnly={readOnly}
                      maxLength={80}
                      onChange={(event) => {
                        const failureRows = [...payload.failureRows];
                        failureRows[index] = { ...row, sampleId: event.target.value };
                        patch({ failureRows });
                      }}
                    />
                  </td>
                  <td className="px-2 py-2">
                    <Input
                      value={row.assay}
                      readOnly={readOnly}
                      maxLength={40}
                      onChange={(event) => {
                        const failureRows = [...payload.failureRows];
                        failureRows[index] = { ...row, assay: event.target.value };
                        patch({ failureRows });
                      }}
                    />
                  </td>
                  <td className="px-2 py-2">
                    <Input
                      value={row.reason}
                      readOnly={readOnly}
                      maxLength={240}
                      onChange={(event) => {
                        const failureRows = [...payload.failureRows];
                        failureRows[index] = { ...row, reason: event.target.value };
                        patch({ failureRows });
                      }}
                    />
                  </td>
                  <td className="px-2 py-2">
                    <Input
                      value={row.actionTaken}
                      readOnly={readOnly}
                      maxLength={240}
                      onChange={(event) => {
                        const failureRows = [...payload.failureRows];
                        failureRows[index] = { ...row, actionTaken: event.target.value };
                        patch({ failureRows });
                      }}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!readOnly ? (
          <div className="flex flex-wrap gap-2">
            {payload.failureRows.length < DAILY_SAMPLE_PROCESSING_MAX_FAILURE_ROWS ? (
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  patch({
                    failureRows: [...payload.failureRows, emptyDailySampleProcessingFailureRow()],
                  })
                }
              >
                Add failure row
              </Button>
            ) : null}
            {payload.failureRows.length > 0 ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => patch({ failureRows: payload.failureRows.slice(0, -1) })}
              >
                Remove last row
              </Button>
            ) : null}
          </div>
        ) : null}
      </Section>

      <Section title="Remarks (if any)">
        <textarea
          className="min-h-24 w-full rounded border border-border bg-background px-3 py-2 text-sm"
          value={payload.remarks}
          readOnly={readOnly}
          maxLength={1000}
          onChange={(event) => patch({ remarks: event.target.value })}
        />
      </Section>

      <Section title="Prepared and Verified by">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="preparedName" label="Name">
            <Input
              id="preparedName"
              value={payload.preparedName}
              readOnly={readOnly}
              list="daily-sample-processing-employees"
              onChange={(event) =>
                patch({
                  preparedName: event.target.value,
                  preparedDesignation: employeeDesignation(
                    event.target.value,
                    payload.preparedDesignation,
                  ),
                })
              }
            />
          </Field>
          <Field id="preparedDesignation" label="Designation">
            <Input
              id="preparedDesignation"
              value={payload.preparedDesignation}
              readOnly={readOnly}
              maxLength={160}
              onChange={(event) => patch({ preparedDesignation: event.target.value })}
            />
          </Field>
        </div>
        <p className="text-sm text-muted">
          The signature line stays blank on the PDF so the report can be signed on the printed copy.
        </p>
        <datalist id="daily-sample-processing-employees">
          {lookups.employees.map((employee) => (
            <option key={employee.id} value={employee.name} />
          ))}
        </datalist>
      </Section>
    </div>
  );
}

function DailySampleProcessingDetail({ id, form }: { id: string; form: QmsFormTemplate }) {
  const toast = useToast();
  const router = useRouter();
  const query = useGetQmsDailySampleProcessingQuery(id, { refetchOnMountOrArgChange: true });
  const lookupsQuery = useGetQmsDailySampleProcessingLookupsQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });
  const [save, saveState] = useSaveQmsDailySampleProcessingMutation();
  const [complete, completeState] = useCompleteQmsDailySampleProcessingMutation();
  const record = query.currentData?.data;
  const lookups = lookupsQuery.data?.data;
  const [payload, setPayload] = useState<DailySampleProcessingPayload | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [closeOpen, setCloseOpen] = useState(false);

  useEffect(() => {
    if (!record) return;
    setPayload(record.payload);
  }, [record]);

  if (query.isError) {
    return (
      <p className="text-sm">
        {apiErrorMessage(query.error, 'Unable to load this daily sample processing report.')}
      </p>
    );
  }
  if (lookupsQuery.isError) {
    return (
      <p className="text-sm">{apiErrorMessage(lookupsQuery.error, 'Unable to load Ref ID choices.')}</p>
    );
  }
  if (!record || !payload || !lookups) {
    return <p className="text-sm text-muted">Loading daily sample processing report…</p>;
  }
  const currentRecord = record;
  const currentPayload = payload;
  const busy = saveState.isLoading || completeState.isLoading;
  const hasUnsavedChanges = !sameValue(currentPayload, record.payload);
  const readOnly = record.status === 'completed';

  async function persist() {
    const result = await save({ id: currentRecord.id, body: currentPayload }).unwrap();
    setPayload(result.data.payload);
    return result.data;
  }

  async function saveDraft() {
    try {
      await persist();
      toast.success('Draft saved.');
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to save the daily sample processing report.'));
    }
  }

  function closeDraft() {
    if (hasUnsavedChanges) {
      setCloseOpen(true);
      return;
    }
    router.push(BASE_PATH);
  }

  async function download() {
    setDownloading(true);
    try {
      await downloadQmsDailySampleProcessing(currentRecord.id, currentRecord.documentId);
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to download the daily sample processing report.'));
    } finally {
      setDownloading(false);
    }
  }

  async function finishForm() {
    try {
      await persist();
      await complete({ id: currentRecord.id, body: currentPayload }).unwrap();
      toast.success('Daily sample processing report completed.');
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to complete the daily sample processing report.'));
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded border border-border p-4 text-sm">
        <p>Document ID: {record.documentId}</p>
        <p>File ID: {record.fileNumber}</p>
        <p>Ref ID: {payload.refId || '—'}</p>
        <p>Version: {record.version}</p>
        <p>Status: {statusLabel(record)}</p>
      </div>

      {record.status === 'completed' ? (
        <Section title="Signed document">
          <p className="text-sm text-muted">
            {record.uploaded
              ? 'The signed copy of this report has been uploaded to the department documents.'
              : 'Download the report, obtain the signature, and upload the signed PDF or photo.'}
          </p>
          <div className="flex flex-wrap gap-3">
            <QmsViewButton
              name={record.documentId}
              onView={(preview) => viewQmsDailySampleProcessingReport(record.id, preview)}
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
        </Section>
      ) : null}

      <DailySampleProcessingForm
        payload={payload}
        lookups={lookups}
        readOnly={readOnly}
        onChange={setPayload}
      />

      <div className="flex flex-wrap gap-2">
        {record.status === 'draft' ? (
          <>
            <Button type="button" disabled={busy} onClick={() => void saveDraft()}>
              {saveState.isLoading ? 'Saving…' : 'Save draft'}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={busy || downloading}
              onClick={() => void download()}
            >
              {downloading ? 'Downloading…' : 'Download draft'}
            </Button>
            <Button type="button" disabled={busy} onClick={() => void finishForm()}>
              {completeState.isLoading ? 'Completing…' : 'Complete form'}
            </Button>
            <Button type="button" variant="outline" disabled={busy} onClick={closeDraft}>
              Close
            </Button>
          </>
        ) : (
          <Button asChild variant="outline">
            <Link href={BASE_PATH}>Back to forms</Link>
          </Button>
        )}
      </div>

      <Dialog
        open={closeOpen}
        onOpenChange={(open) => {
          if (!open) setCloseOpen(false);
        }}
      >
        <DialogContent>
          <DialogTitle>Close this report?</DialogTitle>
          <DialogDescription>
            Continue keeps working on this report. Close keeps the last saved draft.
          </DialogDescription>
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setCloseOpen(false)}>
              Continue
            </Button>
            <Button type="button" onClick={() => router.push(BASE_PATH)}>
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {uploadOpen ? (
        <UploadCompletedAudit
          departmentId={record.departmentId}
          departmentName={form.departmentName}
          initialDocumentId={record.documentId}
          lockDocument
          onClose={() => setUploadOpen(false)}
        />
      ) : null}
    </div>
  );
}

function DailySampleProcessingContent({ form }: { form: QmsFormTemplate }) {
  const searchParams = useSearchParams();
  const recordId = searchParams.get('record');
  return (
    <>
      <PageHeader kicker="QMS" title={form.name} />
      {recordId ? (
        <DailySampleProcessingDetail id={recordId} form={form} />
      ) : (
        <DailySampleProcessingOverview form={form} />
      )}
    </>
  );
}

export function QmsDailySampleProcessingPage({ form }: { form: QmsFormTemplate }) {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Loading daily sample processing report…</p>}>
      <DailySampleProcessingContent form={form} />
    </Suspense>
  );
}
