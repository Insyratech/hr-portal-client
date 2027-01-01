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
  useCompleteQmsPgxExtractionMutation,
  useGetQmsPgxExtractionListQuery,
  useGetQmsPgxExtractionLookupsQuery,
  useGetQmsPgxExtractionQuery,
  useSaveQmsPgxExtractionMutation,
  useStartQmsPgxExtractionMutation,
} from '@/store/api/api';
import type { QmsFormTemplate } from '@/types/api';
import { downloadQmsPgxExtraction } from './download-qms-form';
import { QmsPreviewTable } from './qms-preview-table';
import { QmsViewButton } from './qms-view-button';
import { UploadCompletedAudit } from './qms-uploaded-documents';
import { viewQmsFormTemplate, viewQmsPgxExtractionReport } from './view-qms-document';
import {
  PGX_EXTRACTION_CODE,
  PGX_EXTRACTION_MAX_SAMPLES,
  PGX_EXTRACTION_OBJECTIVE,
  PGX_EXTRACTION_PLATE_COLUMNS,
  PGX_EXTRACTION_PLATE_ROWS,
  PGX_EXTRACTION_PROTOCOL,
  PGX_EXTRACTION_SAMPLE_STARTER,
  PGX_EXTRACTION_VOLUMES,
  emptyPgxExtractionSample,
  type PgxExtractionLookups,
  type PgxExtractionPayload,
  type PgxExtractionRecord,
} from './qms-pgx-extraction-types';

const BASE_PATH = `/qms/forms/${PGX_EXTRACTION_CODE}`;
const SELECT_CLASS = 'h-10 w-full rounded border border-border bg-background px-3 text-sm';
const TEXTAREA_CLASS = 'min-h-24 w-full rounded border border-border bg-background px-3 py-2 text-sm';

function recordPath(id: string) {
  return `${BASE_PATH}?record=${encodeURIComponent(id)}`;
}

function statusLabel(record: PgxExtractionRecord) {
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

function PgxExtractionOverview({ form }: { form: QmsFormTemplate }) {
  const toast = useToast();
  const router = useRouter();
  const query = useGetQmsPgxExtractionListQuery(undefined, { refetchOnMountOrArgChange: true });
  const [start, startState] = useStartQmsPgxExtractionMutation();
  const records = query.data?.data.records ?? [];

  async function startDraft() {
    try {
      const result = await start().unwrap();
      router.push(recordPath(result.data.id));
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to start the PGx extraction form.'));
    }
  }

  const columns: DataTableColumn<PgxExtractionRecord>[] = [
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
          Start the PGx automated extraction form, save the draft, and close it at any time. Only you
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
        <p className="text-sm">{apiErrorMessage(query.error, 'Unable to load PGx extraction forms.')}</p>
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
              emptyDescription="Completed PGx extraction forms will appear here."
            />
          </section>
        </>
      )}
    </div>
  );
}

function PgxExtractionForm({
  payload,
  lookups,
  readOnly,
  onChange,
}: {
  payload: PgxExtractionPayload;
  lookups: PgxExtractionLookups;
  readOnly: boolean;
  onChange: (payload: PgxExtractionPayload) => void;
}) {
  const selectedReference = lookups.references.some((item) => item.fileNumber === payload.refId)
    ? payload.refId
    : '';

  function patch(partial: Partial<PgxExtractionPayload>) {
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
        <p className="text-sm leading-6">Objective: {PGX_EXTRACTION_OBJECTIVE}</p>
      </Section>

      <Section title="Reagents">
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
            <div key={index} className="grid gap-3 rounded border border-border p-3 sm:grid-cols-5">
              <Field id={`sampleId-${index}`} label={`S. no ${index + 1} Sample ID`}>
                <Input
                  id={`sampleId-${index}`}
                  value={item.sampleId}
                  readOnly={readOnly}
                  maxLength={80}
                  onChange={(event) => {
                    const samples = [...payload.samples];
                    samples[index] = { ...item, sampleId: event.target.value };
                    patch({ samples });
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
                    patch({ samples });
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
                    patch({ samples });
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
                    patch({ samples });
                  }}
                />
              </Field>
              <Field id={`wellNo-${index}`} label="Well, No in plate">
                <Input
                  id={`wellNo-${index}`}
                  value={item.wellNo}
                  readOnly={readOnly}
                  maxLength={40}
                  onChange={(event) => {
                    const samples = [...payload.samples];
                    samples[index] = { ...item, wellNo: event.target.value };
                    patch({ samples });
                  }}
                />
              </Field>
            </div>
          ))}
        </div>
        {!readOnly ? (
          <div className="flex flex-wrap gap-2">
            {payload.samples.length < PGX_EXTRACTION_MAX_SAMPLES ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => patch({ samples: [...payload.samples, emptyPgxExtractionSample()] })}
              >
                Add sample
              </Button>
            ) : null}
            {payload.samples.length > PGX_EXTRACTION_SAMPLE_STARTER ? (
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

      <Section title="Protocol">
        {PGX_EXTRACTION_PROTOCOL.slice(0, 2).map((step) => (
          <div key={step.title}>
            <p className="text-sm font-medium">{step.title}</p>
            <p className="mt-1 text-sm leading-6">{step.text}</p>
          </div>
        ))}
      </Section>

      <Section title="II – Reagents loading order / Volume">
        <div className="grid gap-6 lg:grid-cols-2">
          {payload.plates.map((plate, plateIndex) => (
            <div key={plateIndex} className="overflow-x-auto">
              <p className="mb-2 text-sm font-medium">Sample loaded into plate {plateIndex + 1}</p>
              <table className="border-collapse text-xs">
                <thead>
                  <tr>
                    <th className="border border-border px-2 py-1" />
                    {Array.from({ length: PGX_EXTRACTION_PLATE_COLUMNS }, (_, columnIndex) => (
                      <th key={columnIndex} className="border border-border px-2 py-1 font-medium">
                        {columnIndex + 1}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {PGX_EXTRACTION_PLATE_ROWS.map((rowLabel, rowIndex) => (
                    <tr key={rowLabel}>
                      <th className="border border-border px-2 py-1">{rowLabel}</th>
                      {Array.from({ length: PGX_EXTRACTION_PLATE_COLUMNS }, (_, columnIndex) => (
                        <td key={columnIndex} className="border border-border p-1">
                          <Input
                            aria-label={`Plate ${plateIndex + 1} well ${rowLabel}${columnIndex + 1}`}
                            className="h-8 w-16 px-1 text-xs"
                            value={plate[rowIndex]?.[columnIndex] ?? ''}
                            readOnly={readOnly}
                            maxLength={40}
                            onChange={(event) => {
                              const plates = payload.plates.map((current) =>
                                current.map((row) => [...row]),
                              );
                              const row = plates[plateIndex]?.[rowIndex];
                              if (!row) return;
                              row[columnIndex] = event.target.value;
                              patch({ plates });
                            }}
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
        <div>
          <p className="text-sm font-medium">Volume added to each well per sample -</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
            {PGX_EXTRACTION_VOLUMES.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
        {PGX_EXTRACTION_PROTOCOL.slice(2).map((step) => (
          <div key={step.title}>
            <p className="text-sm font-medium">{step.title}</p>
            <p className="mt-1 text-sm leading-6">{step.text}</p>
          </div>
        ))}
      </Section>

      <Section title="V QC Check">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="gelPercent" label="% of Gel used">
            <Input
              id="gelPercent"
              value={payload.gelPercent}
              readOnly={readOnly}
              maxLength={40}
              onChange={(event) => patch({ gelPercent: event.target.value })}
            />
          </Field>
          <Field id="gelStatus" label="Gel Status (fresh / recast)">
            <Input
              id="gelStatus"
              value={payload.gelStatus}
              readOnly={readOnly}
              maxLength={80}
              onChange={(event) => patch({ gelStatus: event.target.value })}
            />
          </Field>
          <Field id="bufferStatus" label="Buffer Status">
            <Input
              id="bufferStatus"
              value={payload.bufferStatus}
              readOnly={readOnly}
              maxLength={80}
              onChange={(event) => patch({ bufferStatus: event.target.value })}
            />
          </Field>
          <Field id="samplesPassed" label="No: of Sample passed">
            <Input
              id="samplesPassed"
              value={payload.samplesPassed}
              readOnly={readOnly}
              maxLength={40}
              onChange={(event) => patch({ samplesPassed: event.target.value })}
            />
          </Field>
        </div>
        <Field id="result" label="Result: (Observation/Evidence/ Loading order)">
          <textarea
            id="result"
            className={TEXTAREA_CLASS}
            value={payload.result}
            readOnly={readOnly}
            maxLength={2000}
            onChange={(event) => patch({ result: event.target.value })}
          />
        </Field>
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
              list="pgx-extraction-employees"
              onChange={(event) => patch({ verifiedBy: event.target.value })}
            />
          </Field>
        </div>
        <datalist id="pgx-extraction-employees">
          {lookups.employees.map((employee) => (
            <option key={employee.id} value={employee.name} />
          ))}
        </datalist>
      </Section>
    </div>
  );
}

function PgxExtractionDetail({ id, form }: { id: string; form: QmsFormTemplate }) {
  const toast = useToast();
  const router = useRouter();
  const query = useGetQmsPgxExtractionQuery(id, { refetchOnMountOrArgChange: true });
  const lookupsQuery = useGetQmsPgxExtractionLookupsQuery(undefined, { refetchOnMountOrArgChange: true });
  const [save, saveState] = useSaveQmsPgxExtractionMutation();
  const [complete, completeState] = useCompleteQmsPgxExtractionMutation();
  const record = query.data?.data;
  const lookups = lookupsQuery.data?.data;
  const [payload, setPayload] = useState<PgxExtractionPayload | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [closeOpen, setCloseOpen] = useState(false);

  useEffect(() => {
    if (!record) return;
    setPayload(record.payload);
  }, [record]);

  if (query.isError) {
    return <p className="text-sm">{apiErrorMessage(query.error, 'Unable to load this PGx extraction form.')}</p>;
  }
  if (lookupsQuery.isError) {
    return <p className="text-sm">{apiErrorMessage(lookupsQuery.error, 'Unable to load Ref ID choices.')}</p>;
  }
  if (!record || !payload || !lookups) {
    return <p className="text-sm text-muted">Loading PGx extraction form…</p>;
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
      toast.error(apiErrorMessage(cause, 'Unable to save the PGx extraction form.'));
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
      await downloadQmsPgxExtraction(currentRecord.id, currentRecord.documentId);
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to download the PGx extraction form.'));
    } finally {
      setDownloading(false);
    }
  }

  async function finishForm() {
    try {
      await persist();
      await complete({ id: currentRecord.id, body: currentPayload }).unwrap();
      toast.success('PGx extraction form completed.');
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to complete the PGx extraction form.'));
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
              onView={(preview) => viewQmsPgxExtractionReport(record.id, preview)}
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

      <PgxExtractionForm payload={payload} lookups={lookups} readOnly={readOnly} onChange={setPayload} />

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

function PgxExtractionContent({ form }: { form: QmsFormTemplate }) {
  const searchParams = useSearchParams();
  const recordId = searchParams.get('record');
  return (
    <>
      <PageHeader kicker="QMS" title={form.name} />
      {recordId ? <PgxExtractionDetail id={recordId} form={form} /> : <PgxExtractionOverview form={form} />}
    </>
  );
}

export function QmsPgxExtractionPage({ form }: { form: QmsFormTemplate }) {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Loading PGx extraction form…</p>}>
      <PgxExtractionContent form={form} />
    </Suspense>
  );
}
