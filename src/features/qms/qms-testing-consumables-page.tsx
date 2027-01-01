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
  useCompleteQmsTestingConsumablesMutation,
  useGetQmsTestingConsumablesListQuery,
  useGetQmsTestingConsumablesLookupsQuery,
  useGetQmsTestingConsumablesQuery,
  useSaveQmsTestingConsumablesMutation,
  useStartQmsTestingConsumablesMutation,
} from '@/store/api/api';
import type { QmsFormTemplate } from '@/types/api';
import { downloadQmsTestingConsumables } from './download-qms-form';
import { QmsPreviewTable } from './qms-preview-table';
import { QmsViewButton } from './qms-view-button';
import { UploadCompletedAudit } from './qms-uploaded-documents';
import { viewQmsFormTemplate, viewQmsTestingConsumablesReport } from './view-qms-document';
import {
  TESTING_CONSUMABLES_CODE,
  TESTING_CONSUMABLES_MAX_ITEMS,
  TESTING_CONSUMABLES_STARTER_COUNT,
  TESTING_CONSUMABLES_USAGE,
  emptyTestingConsumablesItem,
  type TestingConsumablesLookups,
  type TestingConsumablesPayload,
  type TestingConsumablesRecord,
} from './qms-testing-consumables-types';

const BASE_PATH = `/qms/forms/${TESTING_CONSUMABLES_CODE}`;
const SELECT_CLASS = 'h-10 w-full rounded border border-border bg-background px-3 text-sm';

function recordPath(id: string) {
  return `${BASE_PATH}?record=${encodeURIComponent(id)}`;
}

function statusLabel(record: TestingConsumablesRecord) {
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

function TestingConsumablesOverview({ form }: { form: QmsFormTemplate }) {
  const toast = useToast();
  const router = useRouter();
  const query = useGetQmsTestingConsumablesListQuery(undefined, { refetchOnMountOrArgChange: true });
  const [start, startState] = useStartQmsTestingConsumablesMutation();
  const records = query.data?.data.records ?? [];

  async function startDraft() {
    try {
      const result = await start().unwrap();
      router.push(recordPath(result.data.id));
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to start the testing consumables form.'));
    }
  }

  const columns: DataTableColumn<TestingConsumablesRecord>[] = [
    { id: 'documentId', header: 'Document ID', cell: (row) => row.documentId },
    { id: 'batchId', header: 'Batch ID', cell: (row) => row.payload.batchId || '—' },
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
          Start the testing consumables form, save the draft, and close it at any time. Only you can
          see your drafts. After the form is complete, download it, sign it, and upload the signed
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
        <p className="text-sm">
          {apiErrorMessage(query.error, 'Unable to load testing consumables forms.')}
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
              emptyDescription="Start a new form to issue a Document ID and record the batch consumables."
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
              emptyDescription="Completed testing consumables forms will appear here."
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

function TestingConsumablesForm({
  payload,
  lookups,
  readOnly,
  onChange,
}: {
  payload: TestingConsumablesPayload;
  lookups: TestingConsumablesLookups;
  readOnly: boolean;
  onChange: (payload: TestingConsumablesPayload) => void;
}) {
  const selectedReference = lookups.references.some((item) => item.fileNumber === payload.refId)
    ? payload.refId
    : '';

  function patch(partial: Partial<TestingConsumablesPayload>) {
    onChange({ ...payload, ...partial });
  }

  function patchItem(index: number, partial: Partial<TestingConsumablesPayload['items'][number]>) {
    const items = [...payload.items];
    const current = items[index];
    if (!current) return;
    items[index] = { ...current, ...partial };
    patch({ items });
  }

  function employeeDesignation(name: string, current: string) {
    return lookups.employees.find((item) => item.name === name)?.designation || current;
  }

  return (
    <div className="space-y-6">
      <Section
        title="Batch details"
        description="Type a Ref ID or choose an existing Testing and Reporting File ID. Enter the Batch ID used on the bench."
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
          <Field id="batchId" label="Batch ID">
            <Input
              id="batchId"
              value={payload.batchId}
              readOnly={readOnly}
              maxLength={80}
              onChange={(event) => patch({ batchId: event.target.value })}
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
        </div>
      </Section>

      <Section
        title="Testing consumables"
        description="The form starts with the 14 paper rows. Add a row when the batch used another consumable. Quantity is recorded on this form only."
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[44rem] border-collapse text-sm">
            <thead>
              <tr className="border-b border-border text-left">
                <th className="px-2 py-2 font-medium">S. No</th>
                <th className="px-2 py-2 font-medium">Description</th>
                <th className="px-2 py-2 font-medium">Make</th>
                <th className="px-2 py-2 font-medium">Catalog Number</th>
                <th className="px-2 py-2 font-medium">Quantity</th>
              </tr>
            </thead>
            <tbody>
              {payload.items.map((row, index) => (
                <tr key={`consumable-${index}`} className="border-b border-border align-top">
                  <td className="px-2 py-2">{index + 1}</td>
                  <td className="px-2 py-2">
                    <Input
                      value={row.description}
                      readOnly={readOnly}
                      maxLength={160}
                      onChange={(event) => patchItem(index, { description: event.target.value })}
                    />
                  </td>
                  <td className="px-2 py-2">
                    <Input
                      value={row.make}
                      readOnly={readOnly}
                      maxLength={80}
                      onChange={(event) => patchItem(index, { make: event.target.value })}
                    />
                  </td>
                  <td className="px-2 py-2">
                    <Input
                      value={row.catalogNumber}
                      readOnly={readOnly}
                      maxLength={80}
                      onChange={(event) => patchItem(index, { catalogNumber: event.target.value })}
                    />
                  </td>
                  <td className="px-2 py-2">
                    <Input
                      value={row.quantity}
                      readOnly={readOnly}
                      inputMode="decimal"
                      maxLength={16}
                      onChange={(event) => patchItem(index, { quantity: event.target.value })}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!readOnly ? (
          <div className="flex flex-wrap gap-2">
            {payload.items.length < TESTING_CONSUMABLES_MAX_ITEMS ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => patch({ items: [...payload.items, emptyTestingConsumablesItem()] })}
              >
                Add row
              </Button>
            ) : null}
            {payload.items.length > TESTING_CONSUMABLES_STARTER_COUNT ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => patch({ items: payload.items.slice(0, -1) })}
              >
                Remove last row
              </Button>
            ) : null}
          </div>
        ) : null}
      </Section>

      <Section title="General Consumables (Bulk Usage)">
        <p className="text-sm leading-6">{TESTING_CONSUMABLES_USAGE}</p>
      </Section>

      <Section title="Verified By">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="verifiedName" label="Name">
            <Input
              id="verifiedName"
              value={payload.verifiedName}
              readOnly={readOnly}
              list="testing-consumables-employees"
              onChange={(event) =>
                patch({
                  verifiedName: event.target.value,
                  verifiedDesignation: employeeDesignation(
                    event.target.value,
                    payload.verifiedDesignation,
                  ),
                })
              }
            />
          </Field>
          <Field id="verifiedDesignation" label="Designation">
            <Input
              id="verifiedDesignation"
              value={payload.verifiedDesignation}
              readOnly={readOnly}
              maxLength={160}
              onChange={(event) => patch({ verifiedDesignation: event.target.value })}
            />
          </Field>
        </div>
        <p className="text-sm text-muted">
          The signature line stays blank on the PDF so the verifier can sign the printed copy.
        </p>
        <datalist id="testing-consumables-employees">
          {lookups.employees.map((employee) => (
            <option key={employee.id} value={employee.name} />
          ))}
        </datalist>
      </Section>
    </div>
  );
}

function TestingConsumablesDetail({ id, form }: { id: string; form: QmsFormTemplate }) {
  const toast = useToast();
  const router = useRouter();
  const query = useGetQmsTestingConsumablesQuery(id, { refetchOnMountOrArgChange: true });
  const lookupsQuery = useGetQmsTestingConsumablesLookupsQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });
  const [save, saveState] = useSaveQmsTestingConsumablesMutation();
  const [complete, completeState] = useCompleteQmsTestingConsumablesMutation();
  const record = query.currentData?.data;
  const lookups = lookupsQuery.data?.data;
  const [payload, setPayload] = useState<TestingConsumablesPayload | null>(null);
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
        {apiErrorMessage(query.error, 'Unable to load this testing consumables form.')}
      </p>
    );
  }
  if (lookupsQuery.isError) {
    return (
      <p className="text-sm">{apiErrorMessage(lookupsQuery.error, 'Unable to load Ref ID choices.')}</p>
    );
  }
  if (!record || !payload || !lookups) {
    return <p className="text-sm text-muted">Loading testing consumables form…</p>;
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
      toast.error(apiErrorMessage(cause, 'Unable to save the testing consumables form.'));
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
      await downloadQmsTestingConsumables(currentRecord.id, currentRecord.documentId);
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to download the testing consumables form.'));
    } finally {
      setDownloading(false);
    }
  }

  async function finishForm() {
    try {
      await persist();
      await complete({ id: currentRecord.id, body: currentPayload }).unwrap();
      toast.success('Testing consumables form completed.');
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to complete the testing consumables form.'));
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
              onView={(preview) => viewQmsTestingConsumablesReport(record.id, preview)}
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

      <TestingConsumablesForm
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

function TestingConsumablesContent({ form }: { form: QmsFormTemplate }) {
  const searchParams = useSearchParams();
  const recordId = searchParams.get('record');
  return (
    <>
      <PageHeader kicker="QMS" title={form.name} />
      {recordId ? (
        <TestingConsumablesDetail id={recordId} form={form} />
      ) : (
        <TestingConsumablesOverview form={form} />
      )}
    </>
  );
}

export function QmsTestingConsumablesPage({ form }: { form: QmsFormTemplate }) {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Loading testing consumables form…</p>}>
      <TestingConsumablesContent form={form} />
    </Suspense>
  );
}
