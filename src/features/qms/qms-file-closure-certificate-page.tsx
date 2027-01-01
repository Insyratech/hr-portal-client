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
  useCompleteQmsFileClosureCertificateMutation,
  useGetQmsFileClosureCertificateListQuery,
  useGetQmsFileClosureCertificateLookupsQuery,
  useGetQmsFileClosureCertificateQuery,
  useSaveQmsFileClosureCertificateMutation,
  useStartQmsFileClosureCertificateMutation,
} from '@/store/api/api';
import type { QmsFormTemplate } from '@/types/api';
import { downloadQmsFileClosureCertificate } from './download-qms-form';
import { QmsPreviewTable } from './qms-preview-table';
import { QmsViewButton } from './qms-view-button';
import { UploadCompletedAudit } from './qms-uploaded-documents';
import { viewQmsFileClosureCertificateReport, viewQmsFormTemplate } from './view-qms-document';
import {
  FILE_CLOSURE_CERTIFICATE_CODE,
  FILE_CLOSURE_CERTIFICATE_REASON,
  type FileClosureCertificateLookups,
  type FileClosureCertificatePayload,
  type FileClosureCertificateRecord,
} from './qms-file-closure-certificate-types';

const BASE_PATH = `/qms/forms/${FILE_CLOSURE_CERTIFICATE_CODE}`;
const SELECT_CLASS = 'h-10 w-full rounded border border-border bg-background px-3 text-sm';

function recordPath(id: string) {
  return `${BASE_PATH}?record=${encodeURIComponent(id)}`;
}

function statusLabel(record: FileClosureCertificateRecord) {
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

function FileClosureCertificateOverview({ form }: { form: QmsFormTemplate }) {
  const toast = useToast();
  const router = useRouter();
  const query = useGetQmsFileClosureCertificateListQuery(undefined, { refetchOnMountOrArgChange: true });
  const [start, startState] = useStartQmsFileClosureCertificateMutation();
  const records = query.data?.data.records ?? [];

  async function startDraft() {
    try {
      const result = await start().unwrap();
      router.push(recordPath(result.data.id));
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to start the file closure certificate.'));
    }
  }

  const columns: DataTableColumn<FileClosureCertificateRecord>[] = [
    { id: 'documentId', header: 'Document ID', cell: (row) => row.documentId },
    { id: 'fileName', header: 'File Name', cell: (row) => row.payload.closedFileName || '—' },
    { id: 'month', header: 'Month', cell: (row) => row.payload.closureMonth || '—' },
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
          Start the file closure certificate, save the draft, and close it at any time. Only you can
          see your drafts. After the form is complete, download it, sign it, and upload the signed
          copy.
        </p>
        <div className="flex flex-wrap gap-2">
          <QmsViewButton name={form.name} onView={(preview) => viewQmsFormTemplate(form.code, preview)} />
          <Button type="button" onClick={() => void startDraft()} disabled={startState.isLoading}>
            {startState.isLoading ? 'Starting…' : 'Start new certificate'}
          </Button>
        </div>
      </div>
      {query.isError ? (
        <p className="text-sm">
          {apiErrorMessage(query.error, 'Unable to load file closure certificates.')}
        </p>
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
              emptyDescription="Start a new certificate to issue a Document ID and enter the closed file details."
            />
          </section>
          <section className="border-t border-border pt-6">
            <h2 className="mb-3 text-sm font-medium">Completed certificates</h2>
            <QmsPreviewTable
              title="Completed certificates"
              columns={columns}
              rows={records.filter((record) => record.status === 'completed')}
              loading={query.isLoading}
              emptyTitle="No completed certificates"
              emptyDescription="Completed file closure certificates will appear here."
            />
          </section>
        </>
      )}
    </div>
  );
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

function FileClosureCertificateForm({
  payload,
  lookups,
  readOnly,
  onChange,
}: {
  payload: FileClosureCertificatePayload;
  lookups: FileClosureCertificateLookups;
  readOnly: boolean;
  onChange: (payload: FileClosureCertificatePayload) => void;
}) {
  const selectedReference = lookups.references.some((item) => item.fileNumber === payload.refId)
    ? payload.refId
    : '';

  function patch(partial: Partial<FileClosureCertificatePayload>) {
    onChange({ ...payload, ...partial });
  }

  function employeeDesignation(name: string, current: string) {
    return lookups.employees.find((item) => item.name === name)?.designation || current;
  }

  return (
    <div className="space-y-6">
      <Section
        title="Certificate details"
        description="Type a Ref ID or choose an existing Testing and Reporting File ID."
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
              <option value="">Select Testing File ID</option>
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
          <Field id="certificateDate" label="Date">
            <Input
              id="certificateDate"
              type="date"
              value={payload.certificateDate}
              readOnly={readOnly}
              onChange={(event) => patch({ certificateDate: event.target.value })}
            />
          </Field>
          <Field id="closureMonth" label="Month">
            <Input
              id="closureMonth"
              type="month"
              value={payload.closureMonth}
              readOnly={readOnly}
              onChange={(event) => patch({ closureMonth: event.target.value })}
            />
          </Field>
          <Field id="closedFileName" label="File Name">
            <Input
              id="closedFileName"
              value={payload.closedFileName}
              readOnly={readOnly}
              maxLength={160}
              onChange={(event) => patch({ closedFileName: event.target.value })}
            />
          </Field>
          <Field id="closedDepartment" label="Department">
            <Input
              id="closedDepartment"
              value={payload.closedDepartment}
              readOnly={readOnly}
              maxLength={160}
              onChange={(event) => patch({ closedDepartment: event.target.value })}
            />
          </Field>
        </div>
      </Section>

      <Section title="File contents">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="sampleIdFrom" label="Sample ID from">
            <Input
              id="sampleIdFrom"
              value={payload.sampleIdFrom}
              readOnly={readOnly}
              onChange={(event) => patch({ sampleIdFrom: event.target.value })}
            />
          </Field>
          <Field id="sampleIdTo" label="Sample ID to">
            <Input
              id="sampleIdTo"
              value={payload.sampleIdTo}
              readOnly={readOnly}
              onChange={(event) => patch({ sampleIdTo: event.target.value })}
            />
          </Field>
          <Field id="totalSamples" label="Total samples processed">
            <Input
              id="totalSamples"
              inputMode="numeric"
              value={payload.totalSamples}
              readOnly={readOnly}
              onChange={(event) => patch({ totalSamples: event.target.value })}
            />
          </Field>
          <Field id="comprehensivePanelSamples" label="Comprehensive Panel samples processed">
            <Input
              id="comprehensivePanelSamples"
              inputMode="numeric"
              value={payload.comprehensivePanelSamples}
              readOnly={readOnly}
              onChange={(event) => patch({ comprehensivePanelSamples: event.target.value })}
            />
          </Field>
          <Field id="specialitySamples" label="Speciality samples processed">
            <Input
              id="specialitySamples"
              inputMode="numeric"
              value={payload.specialitySamples}
              readOnly={readOnly}
              onChange={(event) => patch({ specialitySamples: event.target.value })}
            />
          </Field>
          <Field id="singleDrugSamples" label="Single Drug samples processed">
            <Input
              id="singleDrugSamples"
              inputMode="numeric"
              value={payload.singleDrugSamples}
              readOnly={readOnly}
              onChange={(event) => patch({ singleDrugSamples: event.target.value })}
            />
          </Field>
          <Field id="rejectedFailedSamples" label="Rejected/failed samples processed">
            <Input
              id="rejectedFailedSamples"
              inputMode="numeric"
              value={payload.rejectedFailedSamples}
              readOnly={readOnly}
              onChange={(event) => patch({ rejectedFailedSamples: event.target.value })}
            />
          </Field>
        </div>
      </Section>

      <Section title="Closure">
        <p className="text-sm">
          Reason for Closure of the File: {FILE_CLOSURE_CERTIFICATE_REASON}
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="retentionPeriod" label="Retention Period">
            <Input
              id="retentionPeriod"
              value={payload.retentionPeriod}
              readOnly={readOnly}
              onChange={(event) => patch({ retentionPeriod: event.target.value })}
            />
          </Field>
          <Field id="maintainedBy" label="Maintained By">
            <Input
              id="maintainedBy"
              value={payload.maintainedBy}
              readOnly={readOnly}
              list="file-closure-employees"
              onChange={(event) => patch({ maintainedBy: event.target.value })}
            />
          </Field>
        </div>
      </Section>

      <Section title="Closure Authorized By">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="authorizedName" label="Name">
            <Input
              id="authorizedName"
              value={payload.authorizedName}
              readOnly={readOnly}
              list="file-closure-employees"
              onChange={(event) =>
                patch({
                  authorizedName: event.target.value,
                  authorizedDesignation: employeeDesignation(
                    event.target.value,
                    payload.authorizedDesignation,
                  ),
                })
              }
            />
          </Field>
          <Field id="authorizedDesignation" label="Designation">
            <Input
              id="authorizedDesignation"
              value={payload.authorizedDesignation}
              readOnly={readOnly}
              onChange={(event) => patch({ authorizedDesignation: event.target.value })}
            />
          </Field>
          <Field id="authorizedDate" label="Date">
            <Input
              id="authorizedDate"
              type="date"
              value={payload.authorizedDate}
              readOnly={readOnly}
              onChange={(event) => patch({ authorizedDate: event.target.value })}
            />
          </Field>
        </div>
      </Section>

      <Section title="Quality Assurance Review / Approval">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="qaName" label="Name">
            <Input
              id="qaName"
              value={payload.qaName}
              readOnly={readOnly}
              list="file-closure-employees"
              onChange={(event) =>
                patch({
                  qaName: event.target.value,
                  qaDesignation: employeeDesignation(event.target.value, payload.qaDesignation),
                })
              }
            />
          </Field>
          <Field id="qaDesignation" label="Designation">
            <Input
              id="qaDesignation"
              value={payload.qaDesignation}
              readOnly={readOnly}
              onChange={(event) => patch({ qaDesignation: event.target.value })}
            />
          </Field>
          <Field id="qaDate" label="Date">
            <Input
              id="qaDate"
              type="date"
              value={payload.qaDate}
              readOnly={readOnly}
              onChange={(event) => patch({ qaDate: event.target.value })}
            />
          </Field>
        </div>
        <datalist id="file-closure-employees">
          {lookups.employees.map((employee) => (
            <option key={employee.id} value={employee.name} />
          ))}
        </datalist>
      </Section>
    </div>
  );
}

function FileClosureCertificateDetail({ id, form }: { id: string; form: QmsFormTemplate }) {
  const toast = useToast();
  const router = useRouter();
  const query = useGetQmsFileClosureCertificateQuery(id, { refetchOnMountOrArgChange: true });
  const lookupsQuery = useGetQmsFileClosureCertificateLookupsQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });
  const [save, saveState] = useSaveQmsFileClosureCertificateMutation();
  const [complete, completeState] = useCompleteQmsFileClosureCertificateMutation();
  const record = query.currentData?.data;
  const lookups = lookupsQuery.data?.data;
  const [payload, setPayload] = useState<FileClosureCertificatePayload | null>(null);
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
        {apiErrorMessage(query.error, 'Unable to load this file closure certificate.')}
      </p>
    );
  }
  if (lookupsQuery.isError) {
    return (
      <p className="text-sm">{apiErrorMessage(lookupsQuery.error, 'Unable to load Ref ID choices.')}</p>
    );
  }
  if (!record || !payload || !lookups) {
    return <p className="text-sm text-muted">Loading file closure certificate…</p>;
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
      toast.error(apiErrorMessage(cause, 'Unable to save the file closure certificate.'));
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
      await downloadQmsFileClosureCertificate(currentRecord.id, currentRecord.documentId);
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to download the file closure certificate.'));
    } finally {
      setDownloading(false);
    }
  }

  async function finishForm() {
    try {
      await persist();
      await complete({ id: currentRecord.id, body: currentPayload }).unwrap();
      toast.success('File closure certificate completed.');
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to complete the file closure certificate.'));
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
              ? 'The signed copy of this certificate has been uploaded to the department documents.'
              : 'Download the certificate, obtain the signatures, and upload the signed PDF or photo.'}
          </p>
          <div className="flex flex-wrap gap-3">
            <QmsViewButton
              name={record.documentId}
              onView={(preview) => viewQmsFileClosureCertificateReport(record.id, preview)}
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

      <FileClosureCertificateForm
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
              {completeState.isLoading ? 'Completing…' : 'Complete certificate'}
            </Button>
            <Button type="button" variant="outline" disabled={busy} onClick={closeDraft}>
              Close
            </Button>
          </>
        ) : (
          <Button asChild variant="outline">
            <Link href={BASE_PATH}>Back to certificates</Link>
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
          <DialogTitle>Close this certificate?</DialogTitle>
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

function FileClosureCertificateContent({ form }: { form: QmsFormTemplate }) {
  const searchParams = useSearchParams();
  const recordId = searchParams.get('record');
  return (
    <>
      <PageHeader kicker="QMS" title={form.name} />
      {recordId ? (
        <FileClosureCertificateDetail id={recordId} form={form} />
      ) : (
        <FileClosureCertificateOverview form={form} />
      )}
    </>
  );
}

export function QmsFileClosureCertificatePage({ form }: { form: QmsFormTemplate }) {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Loading file closure certificate…</p>}>
      <FileClosureCertificateContent form={form} />
    </Suspense>
  );
}
