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
  useCompleteQmsBatchCoverLetterMutation,
  useGetQmsBatchCoverLetterListQuery,
  useGetQmsBatchCoverLetterLookupsQuery,
  useGetQmsBatchCoverLetterQuery,
  useSaveQmsBatchCoverLetterMutation,
  useStartQmsBatchCoverLetterMutation,
} from '@/store/api/api';
import type { QmsFormTemplate } from '@/types/api';
import { downloadQmsBatchCoverLetter } from './download-qms-form';
import { QmsPreviewTable } from './qms-preview-table';
import { QmsViewButton } from './qms-view-button';
import { UploadCompletedAudit } from './qms-uploaded-documents';
import { viewQmsBatchCoverLetterReport, viewQmsFormTemplate } from './view-qms-document';
import {
  BATCH_COVER_LETTER_ASSAYS,
  BATCH_COVER_LETTER_CODE,
  BATCH_COVER_LETTER_MAX_RESULTS,
  emptyBatchCoverLetterResultRow,
  type BatchCoverLetterLookups,
  type BatchCoverLetterPayload,
  type BatchCoverLetterRecord,
  type BatchCoverLetterResultValue,
} from './qms-batch-cover-letter-types';

const BASE_PATH = `/qms/forms/${BATCH_COVER_LETTER_CODE}`;
const SELECT_CLASS = 'h-10 w-full rounded border border-border bg-background px-3 text-sm';

function recordPath(id: string) {
  return `${BASE_PATH}?record=${encodeURIComponent(id)}`;
}

function statusLabel(record: BatchCoverLetterRecord) {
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

function CoverLetterOverview({ form }: { form: QmsFormTemplate }) {
  const toast = useToast();
  const router = useRouter();
  const query = useGetQmsBatchCoverLetterListQuery(undefined, { refetchOnMountOrArgChange: true });
  const [start, startState] = useStartQmsBatchCoverLetterMutation();
  const records = query.data?.data.records ?? [];

  async function startDraft() {
    try {
      const result = await start().unwrap();
      router.push(recordPath(result.data.id));
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to start the cover letter.'));
    }
  }

  const columns: DataTableColumn<BatchCoverLetterRecord>[] = [
    { id: 'documentId', header: 'Document ID', cell: (row) => row.documentId },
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
          Start the cover letter for batch processed samples, save the draft, and close it at any
          time. Only you can see your drafts. After the form is complete, download it, sign it, and
          upload the signed copy.
        </p>
        <div className="flex flex-wrap gap-2">
          <QmsViewButton name={form.name} onView={(preview) => viewQmsFormTemplate(form.code, preview)} />
          <Button type="button" onClick={() => void startDraft()} disabled={startState.isLoading}>
            {startState.isLoading ? 'Starting…' : 'Start new letter'}
          </Button>
        </div>
      </div>
      {query.isError ? (
        <p className="text-sm">{apiErrorMessage(query.error, 'Unable to load cover letters.')}</p>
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
              emptyDescription="Start a new letter to issue a Document ID and save the batch details."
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
              emptyDescription="Completed cover letters will appear here."
            />
          </section>
        </>
      )}
    </div>
  );
}

function CoverLetterForm({
  payload,
  lookups,
  readOnly,
  onChange,
}: {
  payload: BatchCoverLetterPayload;
  lookups: BatchCoverLetterLookups;
  readOnly: boolean;
  onChange: (payload: BatchCoverLetterPayload) => void;
}) {
  const selectedReference = lookups.references.some((item) => item.fileNumber === payload.refId)
    ? payload.refId
    : '';

  function patch(partial: Partial<BatchCoverLetterPayload>) {
    onChange({ ...payload, ...partial });
  }

  return (
    <div className="space-y-6">
      <Section
        title="Letter identity"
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
            <Label htmlFor="signatureName" className="normal-case tracking-normal text-sm">
              Signature name
            </Label>
            <Input
              id="signatureName"
              value={payload.signatureName}
              readOnly={readOnly}
              list="cover-letter-employees"
              onChange={(event) => patch({ signatureName: event.target.value })}
            />
          </div>
        </div>
        <datalist id="cover-letter-employees">
          {lookups.employees.map((employee) => (
            <option key={employee.id} value={employee.name} />
          ))}
        </datalist>
      </Section>

      <Section title="Batch details">
        <div className="space-y-4">
          {payload.batches.map((row, index) => (
            <div key={row.testPerformed} className="grid gap-3 rounded border border-border p-3 sm:grid-cols-4">
              <p className="sm:col-span-4 text-sm font-medium">
                {index + 1}. {row.testPerformed}
              </p>
              <Input
                type="date"
                value={row.date}
                readOnly={readOnly}
                onChange={(event) => {
                  const batches = [...payload.batches];
                  batches[index] = { ...row, date: event.target.value };
                  patch({ batches });
                }}
              />
              <Input
                value={row.batchId}
                placeholder="30M-GB-YY-Genotyping Batch ID"
                readOnly={readOnly}
                onChange={(event) => {
                  const batches = [...payload.batches];
                  batches[index] = { ...row, batchId: event.target.value };
                  patch({ batches });
                }}
              />
              <Input
                value={row.employeeName}
                placeholder="Name of employee"
                readOnly={readOnly}
                list="cover-letter-employees"
                onChange={(event) => {
                  const batches = [...payload.batches];
                  batches[index] = { ...row, employeeName: event.target.value };
                  patch({ batches });
                }}
              />
              <Input value={row.testPerformed} readOnly />
            </div>
          ))}
        </div>
      </Section>

      <Section title="Result of sample processed">
        <div className="space-y-4 overflow-x-auto">
          {payload.results.map((row, index) => (
            <div key={`result-${index}`} className="min-w-[720px] space-y-2 rounded border border-border p-3">
              <div className="grid gap-3 sm:grid-cols-[80px_1fr]">
                <Input value={String(index + 1)} readOnly />
                <Input
                  value={row.sampleId}
                  placeholder="Sample/Test"
                  readOnly={readOnly}
                  onChange={(event) => {
                    const results = [...payload.results];
                    results[index] = { ...row, sampleId: event.target.value };
                    patch({ results });
                  }}
                />
              </div>
              <div className="grid grid-cols-5 gap-2 sm:grid-cols-10">
                {BATCH_COVER_LETTER_ASSAYS.map((assay) => (
                  <label key={assay} className="text-xs">
                    <span className="mb-1 block font-medium">{assay}</span>
                    <select
                      className={SELECT_CLASS}
                      disabled={readOnly}
                      value={row.results[assay]}
                      onChange={(event) => {
                        const results = [...payload.results];
                        results[index] = {
                          ...row,
                          results: {
                            ...row.results,
                            [assay]: event.target.value as BatchCoverLetterResultValue,
                          },
                        };
                        patch({ results });
                      }}
                    >
                      <option value="">Pass/Fail</option>
                      <option value="Pass">Pass</option>
                      <option value="Fail">Fail</option>
                    </select>
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
        {!readOnly ? (
          <div className="flex flex-wrap gap-2">
            {payload.results.length < BATCH_COVER_LETTER_MAX_RESULTS ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => patch({ results: [...payload.results, emptyBatchCoverLetterResultRow()] })}
              >
                Add sample
              </Button>
            ) : null}
            {payload.results.length > 1 ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => patch({ results: payload.results.slice(0, -1) })}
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

function CoverLetterDetail({ id, form }: { id: string; form: QmsFormTemplate }) {
  const toast = useToast();
  const router = useRouter();
  const query = useGetQmsBatchCoverLetterQuery(id, { refetchOnMountOrArgChange: true });
  const lookupsQuery = useGetQmsBatchCoverLetterLookupsQuery(undefined, { refetchOnMountOrArgChange: true });
  const [save, saveState] = useSaveQmsBatchCoverLetterMutation();
  const [complete, completeState] = useCompleteQmsBatchCoverLetterMutation();
  const record = query.currentData?.data;
  const lookups = lookupsQuery.data?.data;
  const [payload, setPayload] = useState<BatchCoverLetterPayload | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [closeOpen, setCloseOpen] = useState(false);

  useEffect(() => {
    if (!record) return;
    setPayload(record.payload);
  }, [record]);

  if (query.isError) {
    return <p className="text-sm">{apiErrorMessage(query.error, 'Unable to load this cover letter.')}</p>;
  }
  if (lookupsQuery.isError) {
    return (
      <p className="text-sm">{apiErrorMessage(lookupsQuery.error, 'Unable to load Ref ID choices.')}</p>
    );
  }
  if (!record || !payload || !lookups) {
    return <p className="text-sm text-muted">Loading cover letter…</p>;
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
      toast.error(apiErrorMessage(cause, 'Unable to save the cover letter.'));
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
      await downloadQmsBatchCoverLetter(currentRecord.id, currentRecord.documentId);
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to download the cover letter.'));
    } finally {
      setDownloading(false);
    }
  }

  async function finishForm() {
    try {
      await persist();
      await complete({ id: currentRecord.id, body: currentPayload }).unwrap();
      toast.success('Cover letter completed.');
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to complete the cover letter.'));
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
              ? 'The signed copy of this cover letter has been uploaded to the department documents.'
              : 'Download the letter, obtain the signatures, and upload the signed PDF or photo.'}
          </p>
          <div className="flex flex-wrap gap-3">
            <QmsViewButton
              name={record.documentId}
              onView={(preview) => viewQmsBatchCoverLetterReport(record.id, preview)}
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

      <CoverLetterForm payload={payload} lookups={lookups} readOnly={readOnly} onChange={setPayload} />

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

function CoverLetterContent({ form }: { form: QmsFormTemplate }) {
  const searchParams = useSearchParams();
  const recordId = searchParams.get('record');
  return (
    <>
      <PageHeader kicker="QMS" title={form.name} />
      {recordId ? <CoverLetterDetail id={recordId} form={form} /> : <CoverLetterOverview form={form} />}
    </>
  );
}

export function QmsBatchCoverLetterPage({ form }: { form: QmsFormTemplate }) {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Loading cover letter…</p>}>
      <CoverLetterContent form={form} />
    </Suspense>
  );
}
