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
  useCompleteQmsPgxManualExtractionMutation,
  useCompleteQmsPgxManualGelImageMutation,
  useCreateQmsPgxManualGelImageUploadMutation,
  useDeleteQmsPgxManualGelImageMutation,
  useGetQmsPgxManualExtractionListQuery,
  useGetQmsPgxManualExtractionLookupsQuery,
  useGetQmsPgxManualExtractionQuery,
  useSaveQmsPgxManualExtractionMutation,
  useStartQmsPgxManualExtractionMutation,
} from '@/store/api/api';
import type { QmsFormTemplate } from '@/types/api';
import { downloadQmsPgxManualExtraction } from './download-qms-form';
import { putToUploadUrl } from './put-to-upload-url';
import { QmsPreviewTable } from './qms-preview-table';
import { QmsViewButton } from './qms-view-button';
import { UploadCompletedAudit } from './qms-uploaded-documents';
import {
  viewQmsFormTemplate,
  viewQmsPgxManualExtractionReport,
} from './view-qms-document';
import {
  PGX_MANUAL_EXTRACTION_CODE,
  PGX_MANUAL_EXTRACTION_MAX_SAMPLES,
  PGX_MANUAL_EXTRACTION_NOTE,
  PGX_MANUAL_EXTRACTION_OBJECTIVE,
  PGX_MANUAL_EXTRACTION_PROTOCOL,
  PGX_MANUAL_EXTRACTION_SAMPLE_STARTER,
  emptyPgxManualExtractionSample,
  resultsForSamples,
  type PgxManualExtractionLookups,
  type PgxManualExtractionPayload,
  type PgxManualExtractionRecord,
} from './qms-pgx-manual-extraction-types';

const BASE_PATH = `/qms/forms/${PGX_MANUAL_EXTRACTION_CODE}`;
const SELECT_CLASS = 'h-10 w-full rounded border border-border bg-background px-3 text-sm';

function recordPath(id: string) {
  return `${BASE_PATH}?record=${encodeURIComponent(id)}`;
}

function statusLabel(record: PgxManualExtractionRecord) {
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

function Field({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <Label htmlFor={id} className="normal-case tracking-normal text-sm">
        {label}
      </Label>
      {children}
    </div>
  );
}

function sameValue(left: unknown, right: unknown) {
  return JSON.stringify(left) === JSON.stringify(right);
}

function withSampleResults(
  payload: PgxManualExtractionPayload,
  samples: PgxManualExtractionPayload['samples'],
): PgxManualExtractionPayload {
  return { ...payload, samples, results: resultsForSamples(samples, payload.results) };
}

function PgxManualExtractionOverview({ form }: { form: QmsFormTemplate }) {
  const toast = useToast();
  const router = useRouter();
  const query = useGetQmsPgxManualExtractionListQuery(undefined, { refetchOnMountOrArgChange: true });
  const [start, startState] = useStartQmsPgxManualExtractionMutation();
  const records = query.data?.data.records ?? [];

  async function startDraft() {
    try {
      const result = await start().unwrap();
      router.push(recordPath(result.data.id));
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to start the PGx manual extraction form.'));
    }
  }

  const columns: DataTableColumn<PgxManualExtractionRecord>[] = [
    { id: 'documentId', header: 'Document ID', cell: (row) => row.documentId },
    { id: 'testNo', header: 'Test No', cell: (row) => row.payload.testNo || '—' },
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
          Start the PGx manual extraction form, save the draft, and close it at any time. Only you
          can see your drafts. After the form is complete, download it, sign it, and upload the signed
          copy.
        </p>
        <div className="flex flex-wrap gap-2">
          <QmsViewButton name={form.name} onView={(preview) => viewQmsFormTemplate(form.code, preview)} />
          <Button type="button" onClick={() => void startDraft()} disabled={startState.isLoading}>
            {startState.isLoading ? 'Starting…' : 'Start new form'}
          </Button>
        </div>
      </div>
      {query.isError ? (
        <p className="text-sm">{apiErrorMessage(query.error, 'Unable to load PGx manual extraction forms.')}</p>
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
              emptyDescription="Start a new form to issue a Document ID and record the extraction."
            />
          </section>
          <section className="border-t border-border pt-6">
            <h2 className="mb-3 text-sm font-medium">Completed forms</h2>
            <QmsPreviewTable
              title="Completed forms"
              columns={columns}
              rows={records.filter((record) => record.status === 'completed')}
              loading={query.isLoading}
              emptyTitle="No completed forms"
              emptyDescription="Completed PGx manual extraction forms will appear here."
            />
          </section>
        </>
      )}
    </div>
  );
}

function PgxManualExtractionForm({
  payload,
  lookups,
  gelImageName,
  readOnly,
  uploading,
  onChange,
  onUploadGel,
  onRemoveGel,
}: {
  payload: PgxManualExtractionPayload;
  lookups: PgxManualExtractionLookups;
  gelImageName: string;
  readOnly: boolean;
  uploading: boolean;
  onChange: (payload: PgxManualExtractionPayload) => void;
  onUploadGel: (file: File) => void;
  onRemoveGel: () => void;
}) {
  const selectedReference = lookups.references.some((item) => item.fileNumber === payload.refId)
    ? payload.refId
    : '';

  function patch(partial: Partial<PgxManualExtractionPayload>) {
    onChange({ ...payload, ...partial });
  }

  return (
    <div className="space-y-6">
      <Section
        title="Run details"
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
          <Field id="name" label="Name">
            <Input
              id="name"
              value={payload.name}
              readOnly={readOnly}
              maxLength={160}
              onChange={(event) => patch({ name: event.target.value })}
            />
          </Field>
          <Field id="designation" label="Designation">
            <Input
              id="designation"
              value={payload.designation}
              readOnly={readOnly}
              maxLength={160}
              onChange={(event) => patch({ designation: event.target.value })}
            />
          </Field>
          <Field id="employeeId" label="Employee ID">
            <Input
              id="employeeId"
              value={payload.employeeId}
              readOnly={readOnly}
              maxLength={80}
              onChange={(event) => patch({ employeeId: event.target.value })}
            />
          </Field>
          <Field id="testName" label="Test name">
            <Input id="testName" value={payload.testName} readOnly maxLength={80} />
          </Field>
          <Field id="testNo" label="Test No">
            <Input
              id="testNo"
              value={payload.testNo}
              readOnly={readOnly}
              maxLength={80}
              onChange={(event) => patch({ testNo: event.target.value })}
            />
          </Field>
          <Field id="formDate" label="Date">
            <Input
              id="formDate"
              type="date"
              value={payload.formDate}
              readOnly={readOnly}
              onChange={(event) => patch({ formDate: event.target.value })}
            />
          </Field>
          <Field id="qcBatch" label="QC Batch">
            <Input
              id="qcBatch"
              value={payload.qcBatch}
              readOnly={readOnly}
              maxLength={80}
              onChange={(event) => patch({ qcBatch: event.target.value })}
            />
          </Field>
        </div>
        <p className="text-sm leading-6">Objective: {PGX_MANUAL_EXTRACTION_OBJECTIVE}</p>
      </Section>

      <Section title="Reagents" description="Enter the volume used for each reagent.">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-border text-left">
                <th className="py-2 pr-3 font-medium">Description</th>
                <th className="py-2 pr-3 font-medium">Make</th>
                <th className="py-2 pr-3 font-medium">Catalog no</th>
                <th className="py-2 font-medium">Vol</th>
              </tr>
            </thead>
            <tbody>
              {payload.reagents.map((item, index) => (
                <tr key={item.catalogNumber} className="border-b border-border">
                  <td className="py-2 pr-3">{item.description}</td>
                  <td className="py-2 pr-3">{item.make}</td>
                  <td className="py-2 pr-3">{item.catalogNumber}</td>
                  <td className="py-2">
                    <Input
                      aria-label={`${item.description} volume`}
                      value={item.volume}
                      readOnly={readOnly}
                      maxLength={40}
                      onChange={(event) => {
                        const reagents = [...payload.reagents];
                        reagents[index] = { ...item, volume: event.target.value };
                        patch({ reagents });
                      }}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="Instruments">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-border text-left">
                <th className="py-2 pr-3 font-medium">Description</th>
                <th className="py-2 pr-3 font-medium">Make</th>
                <th className="py-2 font-medium">ID No.</th>
              </tr>
            </thead>
            <tbody>
              {payload.instruments.map((item, index) => (
                <tr key={item.description} className="border-b border-border">
                  <td className="py-2 pr-3 align-top">{item.description}</td>
                  <td className="py-2 pr-3 align-top">{item.make}</td>
                  <td className="py-2">
                    <textarea
                      aria-label={`${item.description} ID number`}
                      className="min-h-10 w-full rounded border border-border bg-background px-3 py-2 text-sm"
                      value={item.idNo}
                      readOnly={readOnly}
                      maxLength={400}
                      rows={item.idNo.includes(';') ? 4 : 1}
                      onChange={(event) => {
                        const instruments = [...payload.instruments];
                        instruments[index] = { ...item, idNo: event.target.value };
                        patch({ instruments });
                      }}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="Plasticwares">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-border text-left">
                <th className="py-2 pr-3 font-medium">Description</th>
                <th className="py-2 pr-3 font-medium">Cat. No</th>
                <th className="py-2 pr-3 font-medium">Make</th>
                <th className="py-2 font-medium">Quantity</th>
              </tr>
            </thead>
            <tbody>
              {payload.plastics.map((item, index) => (
                <tr key={item.catalogNumber} className="border-b border-border">
                  <td className="py-2 pr-3">{item.description}</td>
                  <td className="py-2 pr-3">{item.catalogNumber}</td>
                  <td className="py-2 pr-3">{item.make}</td>
                  <td className="py-2">
                    <Input
                      aria-label={`${item.description} quantity`}
                      value={item.quantity}
                      readOnly={readOnly}
                      maxLength={40}
                      onChange={(event) => {
                        const plastics = [...payload.plastics];
                        plastics[index] = { ...item, quantity: event.target.value };
                        patch({ plastics });
                      }}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="Samples Details" description="Label example: PGxT/BB, Date.ID">
        <div className="space-y-3">
          {payload.samples.map((item, index) => (
            <div key={index} className="grid gap-3 rounded border border-border p-3 sm:grid-cols-4">
              <Field id={`sampleId-${index}`} label={`S. no ${index + 1} Sample ID`}>
                <Input
                  id={`sampleId-${index}`}
                  value={item.sampleId}
                  readOnly={readOnly}
                  maxLength={80}
                  onChange={(event) => {
                    const samples = [...payload.samples];
                    samples[index] = { ...item, sampleId: event.target.value };
                    onChange(withSampleResults(payload, samples));
                  }}
                />
              </Field>
              <Field id={`labId-${index}`} label="Lab ID">
                <Input
                  id={`labId-${index}`}
                  value={item.labId}
                  readOnly={readOnly}
                  maxLength={80}
                  onChange={(event) => {
                    const samples = [...payload.samples];
                    samples[index] = { ...item, labId: event.target.value };
                    onChange(withSampleResults(payload, samples));
                  }}
                />
              </Field>
              <Field id={`sampleType-${index}`} label="Sample Type">
                <Input
                  id={`sampleType-${index}`}
                  value={item.sampleType}
                  readOnly={readOnly}
                  maxLength={80}
                  onChange={(event) => {
                    const samples = [...payload.samples];
                    samples[index] = { ...item, sampleType: event.target.value };
                    onChange(withSampleResults(payload, samples));
                  }}
                />
              </Field>
              <Field id={`label-${index}`} label="Label">
                <Input
                  id={`label-${index}`}
                  value={item.label}
                  readOnly={readOnly}
                  maxLength={120}
                  onChange={(event) => {
                    const samples = [...payload.samples];
                    samples[index] = { ...item, label: event.target.value };
                    onChange(withSampleResults(payload, samples));
                  }}
                />
              </Field>
            </div>
          ))}
        </div>
        {!readOnly ? (
          <div className="flex flex-wrap gap-2">
            {payload.samples.length < PGX_MANUAL_EXTRACTION_MAX_SAMPLES ? (
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  onChange(
                    withSampleResults(payload, [...payload.samples, emptyPgxManualExtractionSample()]),
                  )
                }
              >
                Add sample
              </Button>
            ) : null}
            {payload.samples.length > PGX_MANUAL_EXTRACTION_SAMPLE_STARTER ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => onChange(withSampleResults(payload, payload.samples.slice(0, -1)))}
              >
                Remove last sample
              </Button>
            ) : null}
          </div>
        ) : null}
      </Section>

      <Section title="Protocol">
        <ol className="list-decimal space-y-2 pl-5 text-sm leading-6">
          {PGX_MANUAL_EXTRACTION_PROTOCOL.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <p className="text-sm leading-6">({PGX_MANUAL_EXTRACTION_NOTE})</p>
      </Section>

      <Section
        title="Result: (Observation/Evidence/ Loading order)"
        description="A result row is created for each sample that has a Lab ID."
      >
        {payload.results.length === 0 ? (
          <p className="text-sm text-muted">Enter a Lab ID on a sample to add its result row.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-sm">
              <thead>
                <tr className="border-b border-border text-left">
                  <th className="py-2 pr-3 font-medium">Lab ID</th>
                  <th className="py-2 pr-3 font-medium">Concentration (ng/ul)</th>
                  <th className="py-2 pr-3 font-medium">A260/280</th>
                  <th className="py-2 font-medium">A260/230</th>
                </tr>
              </thead>
              <tbody>
                {payload.results.map((item, index) => (
                  <tr key={`${item.labId}-${index}`} className="border-b border-border">
                    <td className="py-2 pr-3">{item.labId}</td>
                    <td className="py-2 pr-3">
                      <Input
                        aria-label={`${item.labId} concentration`}
                        value={item.concentration}
                        readOnly={readOnly}
                        maxLength={40}
                        onChange={(event) => {
                          const results = [...payload.results];
                          results[index] = { ...item, concentration: event.target.value };
                          patch({ results });
                        }}
                      />
                    </td>
                    <td className="py-2 pr-3">
                      <Input
                        aria-label={`${item.labId} A260/280`}
                        value={item.a260280}
                        readOnly={readOnly}
                        maxLength={40}
                        onChange={(event) => {
                          const results = [...payload.results];
                          results[index] = { ...item, a260280: event.target.value };
                          patch({ results });
                        }}
                      />
                    </td>
                    <td className="py-2">
                      <Input
                        aria-label={`${item.labId} A260/230`}
                        value={item.a260230}
                        readOnly={readOnly}
                        maxLength={40}
                        onChange={(event) => {
                          const results = [...payload.results];
                          results[index] = { ...item, a260230: event.target.value };
                          patch({ results });
                        }}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Section>

      <Section title="Gel Image" description="Upload a PNG or JPEG photo of the gel. The photo is printed in the Gel Image box.">
        {gelImageName ? <p className="text-sm">{gelImageName}</p> : <p className="text-sm text-muted">No gel image uploaded.</p>}
        {!readOnly ? (
          <div className="flex flex-wrap items-center gap-3">
            <Input
              aria-label="Gel image"
              type="file"
              accept="image/png,image/jpeg"
              disabled={uploading}
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = '';
                if (file) onUploadGel(file);
              }}
            />
            {gelImageName ? (
              <Button type="button" variant="outline" disabled={uploading} onClick={onRemoveGel}>
                Remove gel image
              </Button>
            ) : null}
          </div>
        ) : null}
      </Section>

      <Section title="Sign-off">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="performedBy" label="Performed By">
            <Input
              id="performedBy"
              value={payload.performedBy}
              readOnly={readOnly}
              maxLength={160}
              onChange={(event) => patch({ performedBy: event.target.value })}
            />
          </Field>
          <Field id="verifiedBy" label="Verified By">
            <Input
              id="verifiedBy"
              value={payload.verifiedBy}
              readOnly={readOnly}
              maxLength={160}
              list="pgx-manual-extraction-employees"
              onChange={(event) => patch({ verifiedBy: event.target.value })}
            />
          </Field>
        </div>
        <datalist id="pgx-manual-extraction-employees">
          {lookups.employees.map((employee) => (
            <option key={employee.id} value={employee.name} />
          ))}
        </datalist>
      </Section>
    </div>
  );
}

function PgxManualExtractionDetail({ id, form }: { id: string; form: QmsFormTemplate }) {
  const toast = useToast();
  const router = useRouter();
  const query = useGetQmsPgxManualExtractionQuery(id, { refetchOnMountOrArgChange: true });
  const lookupsQuery = useGetQmsPgxManualExtractionLookupsQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });
  const [save, saveState] = useSaveQmsPgxManualExtractionMutation();
  const [complete, completeState] = useCompleteQmsPgxManualExtractionMutation();
  const [createUpload, createUploadState] = useCreateQmsPgxManualGelImageUploadMutation();
  const [completeUpload, completeUploadState] = useCompleteQmsPgxManualGelImageMutation();
  const [deleteGel, deleteGelState] = useDeleteQmsPgxManualGelImageMutation();
  const record = query.data?.data;
  const lookups = lookupsQuery.data?.data;
  const [payload, setPayload] = useState<PgxManualExtractionPayload | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [closeOpen, setCloseOpen] = useState(false);

  useEffect(() => {
    if (!record) return;
    setPayload({
      ...record.payload,
      results: resultsForSamples(record.payload.samples, record.payload.results),
    });
  }, [record]);

  if (query.isError) {
    return <p className="text-sm">{apiErrorMessage(query.error, 'Unable to load this PGx manual extraction form.')}</p>;
  }
  if (lookupsQuery.isError) {
    return <p className="text-sm">{apiErrorMessage(lookupsQuery.error, 'Unable to load Ref ID choices.')}</p>;
  }
  if (!record || !payload || !lookups) {
    return <p className="text-sm text-muted">Loading PGx manual extraction form…</p>;
  }
  const currentRecord = record;
  const currentPayload = payload;
  const uploading =
    createUploadState.isLoading || completeUploadState.isLoading || deleteGelState.isLoading;
  const busy = saveState.isLoading || completeState.isLoading || uploading;
  const hasUnsavedChanges = !sameValue(currentPayload, {
    ...record.payload,
    results: resultsForSamples(record.payload.samples, record.payload.results),
  });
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
      toast.error(apiErrorMessage(cause, 'Unable to save the PGx manual extraction form.'));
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
      await downloadQmsPgxManualExtraction(currentRecord.id, currentRecord.documentId);
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to download the PGx manual extraction form.'));
    } finally {
      setDownloading(false);
    }
  }

  async function uploadGel(file: File) {
    try {
      if (hasUnsavedChanges) await persist();
      const session = await createUpload({
        id: currentRecord.id,
        fileName: file.name,
        contentType: file.type || 'image/jpeg',
        sizeBytes: file.size,
      }).unwrap();
      await putToUploadUrl({
        uploadUrl: session.data.uploadUrl,
        file,
        requiredHeaders: session.data.requiredHeaders,
      });
      await completeUpload({ id: currentRecord.id, objectId: session.data.objectId }).unwrap();
      toast.success('Gel image uploaded.');
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to upload the gel image.'));
    }
  }

  async function removeGel() {
    try {
      await deleteGel(currentRecord.id).unwrap();
      toast.success('Gel image removed.');
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to remove the gel image.'));
    }
  }

  async function finishForm() {
    try {
      await persist();
      await complete({ id: currentRecord.id, body: currentPayload }).unwrap();
      toast.success('PGx manual extraction form completed.');
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to complete the PGx manual extraction form.'));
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
              ? 'The signed copy of this form has been uploaded to the department documents.'
              : 'Download the form, obtain the signature, and upload the signed PDF or photo.'}
          </p>
          <div className="flex flex-wrap gap-3">
            <QmsViewButton
              name={record.documentId}
              onView={(preview) => viewQmsPgxManualExtractionReport(record.id, preview)}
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

      <PgxManualExtractionForm
        payload={payload}
        lookups={lookups}
        gelImageName={record.gelImage?.fileName ?? ''}
        readOnly={readOnly}
        uploading={uploading}
        onChange={setPayload}
        onUploadGel={(file) => void uploadGel(file)}
        onRemoveGel={() => void removeGel()}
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

      <Dialog open={closeOpen} onOpenChange={(open) => { if (!open) setCloseOpen(false); }}>
        <DialogContent>
          <DialogTitle>Close this form?</DialogTitle>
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

function PgxManualExtractionContent({ form }: { form: QmsFormTemplate }) {
  const searchParams = useSearchParams();
  const recordId = searchParams.get('record');
  return (
    <>
      <PageHeader kicker="QMS" title={form.name} />
      {recordId ? (
        <PgxManualExtractionDetail id={recordId} form={form} />
      ) : (
        <PgxManualExtractionOverview form={form} />
      )}
    </>
  );
}

export function QmsPgxManualExtractionPage({ form }: { form: QmsFormTemplate }) {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Loading PGx manual extraction form…</p>}>
      <PgxManualExtractionContent form={form} />
    </Suspense>
  );
}
