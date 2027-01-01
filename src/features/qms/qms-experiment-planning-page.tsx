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
import { InventorySearchSelect } from '@/features/inventory/inventory-search-select';
import { useToast } from '@/hooks/use-toast';
import { apiErrorMessage } from '@/lib/api-error';
import { formatIstDateTime } from '@/lib/ist-format';
import {
  useCompleteQmsExperimentPlanningMutation,
  useGetQmsExperimentPlanningListQuery,
  useGetQmsExperimentPlanningLookupsQuery,
  useGetQmsExperimentPlanningQuery,
  useSaveQmsExperimentPlanningMutation,
  useStartQmsExperimentPlanningMutation,
} from '@/store/api/api';
import type { QmsFormTemplate } from '@/types/api';
import { downloadQmsExperimentPlanning } from './download-qms-form';
import { QmsPreviewTable } from './qms-preview-table';
import { QmsViewButton } from './qms-view-button';
import { UploadCompletedAudit } from './qms-uploaded-documents';
import { viewQmsExperimentPlanningReport, viewQmsFormTemplate } from './view-qms-document';
import type {
  AssayQcInstrumentSelection,
  AssayQcLotSelection,
  AssayQcPlasticSelection,
} from './qms-assay-qc-types';
import {
  EXPERIMENT_PLANNING_CODE,
  EXPERIMENT_PLANNING_MAX_MATERIALS,
  EXPERIMENT_PLANNING_MAX_SAMPLES,
  emptyExperimentPlanningSample,
  type ExperimentPlanningLookups,
  type ExperimentPlanningPayload,
  type ExperimentPlanningRecord,
} from './qms-experiment-planning-types';

const BASE_PATH = `/qms/forms/${EXPERIMENT_PLANNING_CODE}`;

function recordPath(id: string) {
  return `${BASE_PATH}?record=${encodeURIComponent(id)}`;
}

function statusLabel(record: ExperimentPlanningRecord) {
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

function Field({
  id,
  label,
  value,
  onValue,
  type = 'text',
  readOnly = false,
}: {
  id: string;
  label: string;
  value: string;
  onValue: (value: string) => void;
  type?: string;
  readOnly?: boolean;
}) {
  return (
    <div className="min-w-0">
      <Label htmlFor={id} className="normal-case tracking-normal text-sm">
        {label}
      </Label>
      <Input
        id={id}
        type={type}
        value={value}
        readOnly={readOnly}
        onChange={(event) => onValue(event.target.value)}
      />
    </div>
  );
}

function Area({
  id,
  label,
  value,
  onValue,
  readOnly = false,
}: {
  id: string;
  label: string;
  value: string;
  onValue: (value: string) => void;
  readOnly?: boolean;
}) {
  return (
    <div>
      <Label htmlFor={id} className="normal-case tracking-normal text-sm">
        {label}
      </Label>
      <textarea
        id={id}
        className="min-h-28 w-full rounded border border-border bg-background px-3 py-2 text-sm"
        value={value}
        readOnly={readOnly}
        onChange={(event) => onValue(event.target.value)}
      />
    </div>
  );
}

function lotLabel(lot: AssayQcLotSelection) {
  return [lot.name, lot.labId, lot.batchNo || lot.manufacturerLot, lot.expiryDate]
    .filter(Boolean)
    .join(' · ');
}

function instrumentLabel(item: AssayQcInstrumentSelection) {
  return [item.description, item.make, item.idNo].filter(Boolean).join(' · ');
}

function plasticLabel(item: AssayQcPlasticSelection) {
  return [item.name, item.stockCode, item.sizeLabel, item.manufacturer || item.brandName]
    .filter(Boolean)
    .join(' · ');
}

function sameValue(left: unknown, right: unknown) {
  return JSON.stringify(left) === JSON.stringify(right);
}

function LotSelect({
  id,
  label,
  value,
  lots,
  onChange,
  readOnly = false,
}: {
  id: string;
  label: string;
  value: AssayQcLotSelection | null;
  lots: AssayQcLotSelection[];
  onChange: (value: AssayQcLotSelection | null) => void;
  readOnly?: boolean;
}) {
  return (
    <div className="min-w-0">
      <Label htmlFor={id} className="normal-case tracking-normal text-sm">
        {label}
      </Label>
      {readOnly ? (
        <Input id={id} value={value ? lotLabel(value) : ''} readOnly />
      ) : (
        <InventorySearchSelect
          id={id}
          label={label}
          value={value?.lotId ?? ''}
          emptyLabel="Select reagent"
          searchPlaceholder="Search reagent, Lab ID, batch, or catalogue…"
          options={lots.map((lot) => ({
            value: lot.lotId,
            name: lot.name,
            label: lotLabel(lot),
            searchTerms: [lot.labId, lot.batchNo, lot.manufacturerLot, lot.catalogNumber, lot.brandName, lot.expiryDate],
          }))}
          onChange={(lotId) => onChange(lots.find((lot) => lot.lotId === lotId) ?? null)}
        />
      )}
    </div>
  );
}

function InstrumentSelect({
  id,
  label,
  value,
  instruments,
  onChange,
  readOnly = false,
}: {
  id: string;
  label: string;
  value: AssayQcInstrumentSelection | null;
  instruments: AssayQcInstrumentSelection[];
  onChange: (value: AssayQcInstrumentSelection | null) => void;
  readOnly?: boolean;
}) {
  return (
    <div className="min-w-0">
      <Label htmlFor={id} className="normal-case tracking-normal text-sm">
        {label}
      </Label>
      {readOnly ? (
        <Input id={id} value={value ? instrumentLabel(value) : ''} readOnly />
      ) : (
        <InventorySearchSelect
          id={id}
          label={label}
          value={value?.instrumentId ?? ''}
          emptyLabel="Select instrument"
          searchPlaceholder="Search description, make, or ID No.…"
          options={instruments.map((item) => ({
            value: item.instrumentId,
            name: item.description,
            label: instrumentLabel(item),
            searchTerms: [item.make, item.idNo, item.calibrationDue],
          }))}
          onChange={(instrumentId) =>
            onChange(instruments.find((item) => item.instrumentId === instrumentId) ?? null)
          }
        />
      )}
    </div>
  );
}

function PlasticSelect({
  id,
  label,
  value,
  plastics,
  onChange,
  readOnly = false,
}: {
  id: string;
  label: string;
  value: AssayQcPlasticSelection | null;
  plastics: AssayQcPlasticSelection[];
  onChange: (value: AssayQcPlasticSelection | null) => void;
  readOnly?: boolean;
}) {
  return (
    <div className="min-w-0">
      <Label htmlFor={id} className="normal-case tracking-normal text-sm">
        {label}
      </Label>
      {readOnly ? (
        <Input id={id} value={value ? plasticLabel(value) : ''} readOnly />
      ) : (
        <InventorySearchSelect
          id={id}
          label={label}
          value={value?.stockId ?? ''}
          emptyLabel="Select plasticware"
          searchPlaceholder="Search item, stock code, size, or manufacturer…"
          options={plastics.map((item) => ({
            value: item.stockId,
            name: item.name,
            label: plasticLabel(item),
            searchTerms: [item.stockCode, item.sizeLabel, item.manufacturer, item.brandName, item.catalogNumber],
          }))}
          onChange={(stockId) => onChange(plastics.find((item) => item.stockId === stockId) ?? null)}
        />
      )}
    </div>
  );
}

function ExperimentPlanningOverview({ form }: { form: QmsFormTemplate }) {
  const toast = useToast();
  const router = useRouter();
  const query = useGetQmsExperimentPlanningListQuery(undefined, { refetchOnMountOrArgChange: true });
  const [start, startState] = useStartQmsExperimentPlanningMutation();
  const records = query.data?.data.records ?? [];

  async function startDraft() {
    try {
      const result = await start().unwrap();
      router.push(recordPath(result.data.id));
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to start the Experiment Planning Sheet.'));
    }
  }

  const columns: DataTableColumn<ExperimentPlanningRecord>[] = [
    { id: 'documentId', header: 'Document ID', cell: (row) => row.documentId },
    { id: 'project', header: 'Project', cell: (row) => row.payload.project || '—' },
    { id: 'expNo', header: 'Exp No.', cell: (row) => row.payload.expNo || '—' },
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
          Start the Experiment Planning Sheet, save the protocol record, and close the draft at any
          time. Only you can see your drafts. After the form is complete, download it, sign it, and
          upload the signed copy.
        </p>
        <div className="flex flex-wrap gap-2">
          <QmsViewButton name={form.name} onView={(preview) => viewQmsFormTemplate(form.code, preview)} />
          <Button type="button" onClick={() => void startDraft()} disabled={startState.isLoading}>
            {startState.isLoading ? 'Starting…' : 'Start new sheet'}
          </Button>
        </div>
      </div>
      {query.isError ? (
        <p className="text-sm">{apiErrorMessage(query.error, 'Unable to load Experiment Planning Sheets.')}</p>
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
              emptyDescription="Start a new sheet to issue a Document ID and save the protocol record."
            />
          </section>
          <section className="border-t border-border pt-6">
            <h2 className="mb-3 text-sm font-medium">Completed sheets</h2>
            <QmsPreviewTable
              title="Completed sheets"
              columns={columns}
              rows={records.filter((record) => record.status === 'completed')}
              loading={query.isLoading}
              emptyTitle="No completed sheets"
              emptyDescription="Completed Experiment Planning Sheets will appear here."
            />
          </section>
        </>
      )}
    </div>
  );
}

function ExperimentPlanningForm({
  payload,
  lookups,
  readOnly,
  onChange,
}: {
  payload: ExperimentPlanningPayload;
  lookups: ExperimentPlanningLookups;
  readOnly: boolean;
  onChange: (payload: ExperimentPlanningPayload) => void;
}) {
  function patch(partial: Partial<ExperimentPlanningPayload>) {
    onChange({ ...payload, ...partial });
  }

  return (
    <div className="space-y-6">
      <Section title="Project identification">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field id="name" label="Name" value={payload.name} onValue={(name) => patch({ name })} readOnly={readOnly} />
          <Field
            id="designation"
            label="Designation"
            value={payload.designation}
            onValue={(designation) => patch({ designation })}
            readOnly={readOnly}
          />
          <Field
            id="employeeId"
            label="Employee ID"
            value={payload.employeeId}
            onValue={(employeeId) => patch({ employeeId })}
            readOnly={readOnly}
          />
          <Field
            id="project"
            label="Project"
            value={payload.project}
            onValue={(project) => patch({ project })}
            readOnly={readOnly}
          />
          <Field
            id="expNo"
            label="Exp No."
            value={payload.expNo}
            onValue={(expNo) => patch({ expNo })}
            readOnly={readOnly}
          />
          <Field
            id="date"
            label="Date"
            type="date"
            value={payload.date}
            onValue={(date) => patch({ date })}
            readOnly={readOnly}
          />
        </div>
        <Area
          id="objective"
          label="Objective"
          value={payload.objective}
          onValue={(objective) => patch({ objective })}
          readOnly={readOnly}
        />
      </Section>

      <Section title="Materials required" description="Select reagents, instruments, and plasticwares from current inventory.">
        <div className="space-y-3">
          {payload.reagents.map((item, index) => (
            <LotSelect
              key={`${item.lotId}-${index}`}
              id={`reagent-${index}`}
              label={`Reagent ${index + 1}`}
              value={item.lotId ? item : null}
              lots={lookups.lots}
              readOnly={readOnly}
              onChange={(next) => {
                const reagents = [...payload.reagents];
                if (next) reagents[index] = next;
                else reagents.splice(index, 1);
                patch({ reagents });
              }}
            />
          ))}
          {!readOnly && payload.reagents.length < EXPERIMENT_PLANNING_MAX_MATERIALS ? (
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                patch({
                  reagents: [
                    ...payload.reagents,
                    {
                      lotId: '',
                      name: '',
                      brandName: '',
                      catalogNumber: '',
                      labId: '',
                      manufacturerLot: '',
                      batchNo: '',
                      expiryDate: '',
                    },
                  ],
                })
              }
            >
              Add reagent
            </Button>
          ) : null}
        </div>
        <div className="space-y-3">
          {payload.instruments.map((item, index) => (
            <InstrumentSelect
              key={`${item.instrumentId}-${index}`}
              id={`instrument-${index}`}
              label={`Instrument ${index + 1}`}
              value={item.instrumentId ? item : null}
              instruments={lookups.instruments}
              readOnly={readOnly}
              onChange={(next) => {
                const instruments = [...payload.instruments];
                if (next) instruments[index] = next;
                else instruments.splice(index, 1);
                patch({ instruments });
              }}
            />
          ))}
          {!readOnly && payload.instruments.length < EXPERIMENT_PLANNING_MAX_MATERIALS ? (
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                patch({
                  instruments: [
                    ...payload.instruments,
                    { instrumentId: '', description: '', make: '', idNo: '', calibrationDue: '' },
                  ],
                })
              }
            >
              Add instrument
            </Button>
          ) : null}
        </div>
        <div className="space-y-3">
          {payload.plastics.map((item, index) => (
            <PlasticSelect
              key={`${item.stockId}-${index}`}
              id={`plastic-${index}`}
              label={`Plasticware ${index + 1}`}
              value={item.stockId ? item : null}
              plastics={lookups.plastics}
              readOnly={readOnly}
              onChange={(next) => {
                const plastics = [...payload.plastics];
                if (next) plastics[index] = next;
                else plastics.splice(index, 1);
                patch({ plastics });
              }}
            />
          ))}
          {!readOnly && payload.plastics.length < EXPERIMENT_PLANNING_MAX_MATERIALS ? (
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                patch({
                  plastics: [
                    ...payload.plastics,
                    {
                      stockId: '',
                      name: '',
                      brandName: '',
                      catalogNumber: '',
                      stockCode: '',
                      manufacturer: '',
                      sizeLabel: '',
                    },
                  ],
                })
              }
            >
              Add plasticware
            </Button>
          ) : null}
        </div>
      </Section>

      <Section title="Samples details">
        <div className="space-y-3">
          {payload.samples.map((row, index) => (
            <div key={`sample-${index}`} className="grid gap-3 sm:grid-cols-5">
              <Input
                value={row.variation}
                placeholder="Variation"
                readOnly={readOnly}
                onChange={(event) => {
                  const samples = [...payload.samples];
                  samples[index] = { ...row, variation: event.target.value };
                  patch({ samples });
                }}
              />
              <Input
                value={row.samplePrimerId}
                placeholder="Sample/Primer ID"
                readOnly={readOnly}
                onChange={(event) => {
                  const samples = [...payload.samples];
                  samples[index] = { ...row, samplePrimerId: event.target.value };
                  patch({ samples });
                }}
              />
              <Input
                value={row.sampleType}
                placeholder="Sample type"
                readOnly={readOnly}
                onChange={(event) => {
                  const samples = [...payload.samples];
                  samples[index] = { ...row, sampleType: event.target.value };
                  patch({ samples });
                }}
              />
              <Input
                type="date"
                value={row.date}
                readOnly={readOnly}
                onChange={(event) => {
                  const samples = [...payload.samples];
                  samples[index] = { ...row, date: event.target.value };
                  patch({ samples });
                }}
              />
              <Input
                value={row.remarks}
                placeholder="Remarks"
                readOnly={readOnly}
                onChange={(event) => {
                  const samples = [...payload.samples];
                  samples[index] = { ...row, remarks: event.target.value };
                  patch({ samples });
                }}
              />
            </div>
          ))}
          {!readOnly ? (
            <div className="flex flex-wrap gap-2">
              {payload.samples.length < EXPERIMENT_PLANNING_MAX_SAMPLES ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => patch({ samples: [...payload.samples, emptyExperimentPlanningSample()] })}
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
        </div>
      </Section>

      <Section title="Protocol">
        <Area
          id="protocol"
          label="Protocol"
          value={payload.protocol}
          onValue={(protocol) => patch({ protocol })}
          readOnly={readOnly}
        />
      </Section>

      <Section title="Result and evidence">
        <Area id="result" label="Result" value={payload.result} onValue={(result) => patch({ result })} readOnly={readOnly} />
        <Area
          id="evidence"
          label="Evidence"
          value={payload.evidence}
          onValue={(evidence) => patch({ evidence })}
          readOnly={readOnly}
        />
      </Section>

      <Section title="Observation">
        <Area
          id="observation"
          label="Observation"
          value={payload.observation}
          onValue={(observation) => patch({ observation })}
          readOnly={readOnly}
        />
      </Section>

      <Section title="Authorisation">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            id="performedBy"
            label="Performed by"
            value={payload.performedBy}
            onValue={(performedBy) => patch({ performedBy })}
            readOnly={readOnly}
          />
          <Field
            id="verifiedBy"
            label="Verified by"
            value={payload.verifiedBy}
            onValue={(verifiedBy) => patch({ verifiedBy })}
            readOnly={readOnly}
          />
        </div>
      </Section>
    </div>
  );
}

function ExperimentPlanningDetail({ id, form }: { id: string; form: QmsFormTemplate }) {
  const toast = useToast();
  const router = useRouter();
  const query = useGetQmsExperimentPlanningQuery(id, { refetchOnMountOrArgChange: true });
  const lookupsQuery = useGetQmsExperimentPlanningLookupsQuery(undefined, { refetchOnMountOrArgChange: true });
  const [save, saveState] = useSaveQmsExperimentPlanningMutation();
  const [complete, completeState] = useCompleteQmsExperimentPlanningMutation();
  const record = query.currentData?.data;
  const lookups = lookupsQuery.data?.data;
  const [payload, setPayload] = useState<ExperimentPlanningPayload | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [closeOpen, setCloseOpen] = useState(false);

  useEffect(() => {
    if (!record) return;
    setPayload(record.payload);
  }, [record]);

  if (query.isError) {
    return <p className="text-sm">{apiErrorMessage(query.error, 'Unable to load this sheet.')}</p>;
  }
  if (lookupsQuery.isError) {
    return (
      <p className="text-sm">
        {apiErrorMessage(lookupsQuery.error, 'Unable to load inventory materials.')}
      </p>
    );
  }
  if (!record || !payload || !lookups) {
    return <p className="text-sm text-muted">Loading sheet…</p>;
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
      toast.error(apiErrorMessage(cause, 'Unable to save the sheet.'));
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
      await downloadQmsExperimentPlanning(currentRecord.id, currentRecord.documentId);
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to download the sheet.'));
    } finally {
      setDownloading(false);
    }
  }

  async function finishForm() {
    try {
      await persist();
      await complete({ id: currentRecord.id, body: currentPayload }).unwrap();
      toast.success('Experiment Planning Sheet completed.');
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to complete the sheet.'));
    }
  }

  return (
    <div className="space-y-6">
      <div className="rounded border border-border p-4 text-sm">
        <p>Document ID: {record.documentId}</p>
        <p>File ID: {record.fileNumber}</p>
        <p>Version: {record.version}</p>
        <p>Status: {statusLabel(record)}</p>
      </div>

      {record.status === 'completed' ? (
        <Section title="Signed document">
          <p className="text-sm text-muted">
            {record.uploaded
              ? 'The signed copy of this sheet has been uploaded to the department documents.'
              : 'Download the report, obtain the signatures, and upload the signed PDF or photo.'}
          </p>
          <div className="flex flex-wrap gap-3">
            <QmsViewButton
              name={record.documentId}
              onView={(preview) => viewQmsExperimentPlanningReport(record.id, preview)}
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

      <ExperimentPlanningForm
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
              {completeState.isLoading ? 'Completing…' : 'Complete sheet'}
            </Button>
            <Button type="button" variant="outline" disabled={busy} onClick={closeDraft}>
              Close
            </Button>
          </>
        ) : (
          <Button asChild variant="outline">
            <Link href={BASE_PATH}>Back to sheets</Link>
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
          <DialogTitle>Close this sheet?</DialogTitle>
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

function ExperimentPlanningContent({ form }: { form: QmsFormTemplate }) {
  const searchParams = useSearchParams();
  const recordId = searchParams.get('record');
  return (
    <>
      <PageHeader kicker="QMS" title={form.name} />
      {recordId ? <ExperimentPlanningDetail id={recordId} form={form} /> : <ExperimentPlanningOverview form={form} />}
    </>
  );
}

export function QmsExperimentPlanningPage({ form }: { form: QmsFormTemplate }) {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Loading Experiment Planning Sheet…</p>}>
      <ExperimentPlanningContent form={form} />
    </Suspense>
  );
}
