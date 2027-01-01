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
  useCompleteQmsBatchIdGenerationMutation,
  useGetQmsBatchIdGenerationListQuery,
  useGetQmsBatchIdGenerationLookupsQuery,
  useGetQmsBatchIdGenerationQuery,
  useSaveQmsBatchIdGenerationMutation,
  useStartQmsBatchIdGenerationMutation,
} from '@/store/api/api';
import type { QmsFormTemplate } from '@/types/api';
import { downloadQmsBatchIdGeneration } from './download-qms-form';
import { QmsPreviewTable } from './qms-preview-table';
import { QmsViewButton } from './qms-view-button';
import { UploadCompletedAudit } from './qms-uploaded-documents';
import { viewQmsBatchIdGenerationReport, viewQmsFormTemplate } from './view-qms-document';
import {
  BATCH_ID_GENERATION_CODE,
  BATCH_ID_GENERATION_MAX_SAMPLES,
  BATCH_ID_GENERATION_PGX_TESTS,
  emptyBatchIdGenerationSampleRow,
  type BatchIdGenerationLookups,
  type BatchIdGenerationPayload,
  type BatchIdGenerationRecord,
  type BatchIdGenerationRemark,
} from './qms-batch-id-generation-types';

const BASE_PATH = `/qms/forms/${BATCH_ID_GENERATION_CODE}`;
const SELECT_CLASS = 'h-10 w-full rounded border border-border bg-background px-3 text-sm';

function recordPath(id: string) {
  return `${BASE_PATH}?record=${encodeURIComponent(id)}`;
}

function statusLabel(record: BatchIdGenerationRecord) {
  if (record.status === 'draft') return 'Draft';
  return record.uploaded ? 'Signed copy uploaded' : 'Awaiting signed copy';
}

function Section({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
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

function BatchIdGenerationOverview({ form }: { form: QmsFormTemplate }) {
  const toast = useToast();
  const router = useRouter();
  const query = useGetQmsBatchIdGenerationListQuery(undefined, { refetchOnMountOrArgChange: true });
  const [start, startState] = useStartQmsBatchIdGenerationMutation();
  const records = query.data?.data.records ?? [];

  async function startDraft() {
    try {
      const result = await start().unwrap();
      router.push(recordPath(result.data.id));
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to start the Batch ID generation letter.'));
    }
  }

  const columns: DataTableColumn<BatchIdGenerationRecord>[] = [
    { id: 'documentId', header: 'Document ID', cell: (row) => row.documentId },
    { id: 'batchId', header: 'Batch ID', cell: (row) => row.payload.batchId || '—' },
    { id: 'refId', header: 'Ref ID', cell: (row) => row.payload.refId || '—' },
    { id: 'date', header: 'Date', cell: (row) => row.payload.letterDate || '—' },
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
          Start the Batch ID generation letter, save the draft, and close it at any time. Only you
          can see your drafts. After the form is complete, download it, sign it, and upload the
          signed copy.
        </p>
        <div className="flex flex-wrap gap-2">
          <QmsViewButton name={form.name} onView={(preview) => viewQmsFormTemplate(form.code, preview)} />
          <Button type="button" onClick={() => void startDraft()} disabled={startState.isLoading}>
            {startState.isLoading ? 'Starting…' : 'Start new letter'}
          </Button>
        </div>
      </div>
      {query.isError ? (
        <p className="text-sm">{apiErrorMessage(query.error, 'Unable to load Batch ID generation letters.')}</p>
      ) : (
        <>
          <section>
            <h2 className="mb-3 text-sm font-medium">Drafts</h2>
            <QmsPreviewTable
              title="Drafts"
              columns={columns}
              rows={records.filter((record) => record.status === 'draft')}
              loading={query.isLoading}
              emptyTitle="No drafts"
              emptyDescription="Start a new letter to issue a Document ID and enter the Batch ID details."
            />
          </section>
          <section className="border-t border-border pt-6">
            <h2 className="mb-3 text-sm font-medium">Completed letters</h2>
            <QmsPreviewTable
              title="Completed letters"
              columns={columns}
              rows={records.filter((record) => record.status === 'completed')}
              loading={query.isLoading}
              emptyTitle="No completed letters"
              emptyDescription="Completed Batch ID generation letters will appear here."
            />
          </section>
        </>
      )}
    </div>
  );
}

function BatchIdGenerationForm({
  payload,
  lookups,
  readOnly,
  onChange,
}: {
  payload: BatchIdGenerationPayload;
  lookups: BatchIdGenerationLookups;
  readOnly: boolean;
  onChange: (payload: BatchIdGenerationPayload) => void;
}) {
  const selectedReference = lookups.references.some((item) => item.fileNumber === payload.refId)
    ? payload.refId
    : '';

  function patch(partial: Partial<BatchIdGenerationPayload>) {
    onChange({ ...payload, ...partial });
  }

  function patchSample(index: number, partial: Partial<BatchIdGenerationPayload['samples'][number]>) {
    const samples = [...payload.samples];
    const current = samples[index];
    if (!current) return;
    samples[index] = { ...current, ...partial };
    patch({ samples });
  }

  return (
    <div className="space-y-6">
      <Section
        title="Letter details"
        description="Type a Ref ID or choose an existing Testing and Reporting File ID."
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="min-w-0">
            <Label htmlFor="refIdSelect" className="normal-case tracking-normal text-sm">
              Choose Ref ID
            </Label>
            <select
              id="refIdSelect"
              className={SELECT_CLASS}
              disabled={readOnly}
              value={selectedReference}
              onChange={(event) => patch({ refId: event.target.value })}
            >
              <option value="">Select Testing File ID</option>
              {lookups.references.map((item) => (
                <option key={item.fileNumber} value={item.fileNumber}>
                  {item.fileNumber} — {item.fileName}
                </option>
              ))}
            </select>
          </div>
          <div className="min-w-0">
            <Label htmlFor="refId" className="normal-case tracking-normal text-sm">
              Ref ID
            </Label>
            <Input
              id="refId"
              value={payload.refId}
              readOnly={readOnly}
              maxLength={80}
              placeholder="Type a Ref ID or choose one above"
              onChange={(event) => patch({ refId: event.target.value })}
            />
          </div>
          <div className="min-w-0">
            <Label htmlFor="letterDate" className="normal-case tracking-normal text-sm">
              Date
            </Label>
            <Input
              id="letterDate"
              type="date"
              value={payload.letterDate}
              readOnly={readOnly}
              onChange={(event) => patch({ letterDate: event.target.value })}
            />
          </div>
          <div className="min-w-0">
            <Label htmlFor="batchId" className="normal-case tracking-normal text-sm">
              Batch ID
            </Label>
            <Input
              id="batchId"
              value={payload.batchId}
              readOnly={readOnly}
              maxLength={80}
              placeholder="30M-GB-YY-Genotyping Batch ID"
              onChange={(event) => patch({ batchId: event.target.value })}
            />
          </div>
          <div className="min-w-0">
            <Label htmlFor="signatureName" className="normal-case tracking-normal text-sm">
              Name
            </Label>
            <Input
              id="signatureName"
              value={payload.signatureName}
              readOnly={readOnly}
              list="batch-id-employees"
              onChange={(event) => {
                const employee = lookups.employees.find((item) => item.name === event.target.value);
                patch({
                  signatureName: event.target.value,
                  signatureDesignation: employee?.designation || payload.signatureDesignation,
                });
              }}
            />
          </div>
          <div className="min-w-0">
            <Label htmlFor="signatureDesignation" className="normal-case tracking-normal text-sm">
              Designation
            </Label>
            <Input
              id="signatureDesignation"
              value={payload.signatureDesignation}
              readOnly={readOnly}
              onChange={(event) => patch({ signatureDesignation: event.target.value })}
            />
          </div>
        </div>
        <datalist id="batch-id-employees">
          {lookups.employees.map((employee) => (
            <option key={employee.id} value={employee.name} />
          ))}
        </datalist>
        <datalist id="batch-id-pgx-tests">
          {BATCH_ID_GENERATION_PGX_TESTS.map((test) => (
            <option key={test} value={test} />
          ))}
        </datalist>
      </Section>

      <Section title="Sample details">
        <div className="space-y-4">
          {payload.samples.map((row, index) => (
            <div key={`sample-${index}`} className="grid gap-3 rounded border border-border p-3 sm:grid-cols-4">
              <p className="sm:col-span-4 text-sm font-medium">Sample {index + 1}</p>
              <Input
                type="date"
                value={row.date}
                readOnly={readOnly}
                onChange={(event) => patchSample(index, { date: event.target.value })}
              />
              <Input
                value={row.sampleId}
                placeholder="Sample ID"
                readOnly={readOnly}
                onChange={(event) => patchSample(index, { sampleId: event.target.value })}
              />
              <Input
                value={row.labId}
                placeholder="Lab ID"
                readOnly={readOnly}
                onChange={(event) => patchSample(index, { labId: event.target.value })}
              />
              <Input
                value={row.pgxTest}
                placeholder="PGx Test"
                readOnly={readOnly}
                list="batch-id-pgx-tests"
                onChange={(event) => patchSample(index, { pgxTest: event.target.value })}
              />
              <div className="min-w-0">
                <Label className="normal-case tracking-normal text-sm">Received on</Label>
                <Input
                  type="date"
                  value={row.receivedOn}
                  readOnly={readOnly}
                  onChange={(event) => patchSample(index, { receivedOn: event.target.value })}
                />
              </div>
              <div className="min-w-0">
                <Label className="normal-case tracking-normal text-sm">Isolated on</Label>
                <Input
                  type="date"
                  value={row.isolatedOn}
                  readOnly={readOnly}
                  onChange={(event) => patchSample(index, { isolatedOn: event.target.value })}
                />
              </div>
              <select
                className={SELECT_CLASS}
                disabled={readOnly}
                value={row.remarks}
                onChange={(event) =>
                  patchSample(index, { remarks: event.target.value as BatchIdGenerationRemark })
                }
              >
                <option value="">Passed/Failed</option>
                <option value="Passed">Passed</option>
                <option value="Failed">Failed</option>
              </select>
              <Input
                value={row.testResult}
                placeholder="A1 – A9"
                readOnly={readOnly}
                onChange={(event) => patchSample(index, { testResult: event.target.value })}
              />
            </div>
          ))}
        </div>
        {!readOnly ? (
          <div className="flex flex-wrap gap-2">
            {payload.samples.length < BATCH_ID_GENERATION_MAX_SAMPLES ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => patch({ samples: [...payload.samples, emptyBatchIdGenerationSampleRow()] })}
              >
                Add sample
              </Button>
            ) : null}
            {payload.samples.length > 1 ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => patch({ samples: payload.samples.slice(0, -1) })}
              >
                Remove last sample
              </Button>
            ) : null}
          </div>
        ) : null}
      </Section>
    </div>
  );
}

function BatchIdGenerationDetail({ id, form }: { id: string; form: QmsFormTemplate }) {
  const toast = useToast();
  const router = useRouter();
  const query = useGetQmsBatchIdGenerationQuery(id, { refetchOnMountOrArgChange: true });
  const lookupsQuery = useGetQmsBatchIdGenerationLookupsQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });
  const [save, saveState] = useSaveQmsBatchIdGenerationMutation();
  const [complete, completeState] = useCompleteQmsBatchIdGenerationMutation();
  const record = query.currentData?.data;
  const lookups = lookupsQuery.data?.data;
  const [payload, setPayload] = useState<BatchIdGenerationPayload | null>(null);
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
        {apiErrorMessage(query.error, 'Unable to load this Batch ID generation letter.')}
      </p>
    );
  }
  if (lookupsQuery.isError) {
    return (
      <p className="text-sm">{apiErrorMessage(lookupsQuery.error, 'Unable to load Ref ID choices.')}</p>
    );
  }
  if (!record || !payload || !lookups) {
    return <p className="text-sm text-muted">Loading Batch ID generation letter…</p>;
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
      toast.error(apiErrorMessage(cause, 'Unable to save the Batch ID generation letter.'));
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
      await downloadQmsBatchIdGeneration(currentRecord.id, currentRecord.documentId);
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to download the Batch ID generation letter.'));
    } finally {
      setDownloading(false);
    }
  }

  async function finishForm() {
    try {
      await persist();
      await complete({ id: currentRecord.id, body: currentPayload }).unwrap();
      toast.success('Batch ID generation letter completed.');
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to complete the Batch ID generation letter.'));
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded border border-border p-4 text-sm">
        <p>Document ID: {record.documentId}</p>
        <p>File ID: {record.fileNumber}</p>
        <p>Ref ID: {payload.refId || '—'}</p>
        <p>Batch ID: {payload.batchId || '—'}</p>
        <p>Version: {record.version}</p>
        <p>Status: {statusLabel(record)}</p>
      </div>

      {record.status === 'completed' ? (
        <Section title="Signed document">
          <p className="text-sm text-muted">
            {record.uploaded
              ? 'The signed copy of this letter has been uploaded to the department documents.'
              : 'Download the letter, obtain the signatures, and upload the signed PDF or photo.'}
          </p>
          <div className="flex flex-wrap gap-3">
            <QmsViewButton
              name={record.documentId}
              onView={(preview) => viewQmsBatchIdGenerationReport(record.id, preview)}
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

      <BatchIdGenerationForm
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
            <Button type="button" variant="outline" disabled={busy || downloading} onClick={() => void download()}>
              {downloading ? 'Downloading…' : 'Download draft'}
            </Button>
            <Button type="button" disabled={busy} onClick={() => void finishForm()}>
              {completeState.isLoading ? 'Completing…' : 'Complete letter'}
            </Button>
            <Button type="button" variant="outline" disabled={busy} onClick={closeDraft}>
              Close
            </Button>
          </>
        ) : (
          <Button asChild variant="outline">
            <Link href={BASE_PATH}>Back to letters</Link>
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
          <DialogTitle>Close this letter?</DialogTitle>
          <DialogDescription>
            Continue keeps working on this form. Close keeps the last saved draft.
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

function BatchIdGenerationContent({ form }: { form: QmsFormTemplate }) {
  const searchParams = useSearchParams();
  const recordId = searchParams.get('record');
  return (
    <>
      <PageHeader kicker="QMS" title={form.name} />
      {recordId ? (
        <BatchIdGenerationDetail id={recordId} form={form} />
      ) : (
        <BatchIdGenerationOverview form={form} />
      )}
    </>
  );
}

export function QmsBatchIdGenerationPage({ form }: { form: QmsFormTemplate }) {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Loading Batch ID generation letter…</p>}>
      <BatchIdGenerationContent form={form} />
    </Suspense>
  );
}
