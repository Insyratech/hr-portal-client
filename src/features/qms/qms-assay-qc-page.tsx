'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useMemo, useState, type ReactNode } from 'react';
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
import { ThreeDotsSpinner } from '@/components/ui/three-dots-spinner';
import { useToast } from '@/hooks/use-toast';
import { apiErrorMessage } from '@/lib/api-error';
import { InventorySearchSelect } from '@/features/inventory/inventory-search-select';
import { formatIstDateTime } from '@/lib/ist-format';
import {
  useCompleteQmsAssayQcMutation,
  useCreateQmsAssayQcImageUploadMutation,
  useCompleteQmsAssayQcImageMutation,
  useDeleteQmsAssayQcImageMutation,
  useGetQmsAssayQcListQuery,
  useGetQmsAssayQcLookupsQuery,
  useGetQmsAssayQcQuery,
  useSaveQmsAssayQcMutation,
  useStartQmsAssayQcMutation,
} from '@/store/api/api';
import type { QmsFormTemplate } from '@/types/api';
import { downloadQmsAssayQc } from './download-qms-form';
import { putToUploadUrl } from './put-to-upload-url';
import { QmsPreviewTable } from './qms-preview-table';
import { QmsViewButton } from './qms-view-button';
import { UploadCompletedAudit } from './qms-uploaded-documents';
import { viewQmsAssayQcReport, viewQmsFormTemplate } from './view-qms-document';
import {
  ASSAY_QC_CHECKLIST,
  ASSAY_QC_CODE,
  ASSAY_QC_RUN_CONTROLS,
  ASSAY_QC_TYPE,
  emptyPhase2,
  type AssayQcInstrumentSelection,
  type AssayQcLookups,
  type AssayQcLotSelection,
  type AssayQcPhase1,
  type AssayQcPhase2,
  type AssayQcPhase3,
  type AssayQcPlasticSelection,
  type AssayQcRecord,
} from './qms-assay-qc-types';

const BASE_PATH = `/qms/forms/${ASSAY_QC_CODE}`;
const SELECT_CLASS = 'h-10 w-full rounded border border-border bg-background px-3 text-sm';

function recordPath(id: string) {
  return `${BASE_PATH}?record=${encodeURIComponent(id)}`;
}

function statusLabel(record: AssayQcRecord) {
  if (record.status === 'draft') return `Draft · phase ${Math.min(record.completedPhase + 1, 4)} of 4`;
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
}: {
  id: string;
  label: string;
  value: string;
  onValue: (value: string) => void;
  type?: string;
}) {
  return (
    <div className="min-w-0">
      <Label htmlFor={id} className="normal-case tracking-normal text-sm">
        {label}
      </Label>
      <Input id={id} type={type} value={value} onChange={(event) => onValue(event.target.value)} />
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

function savedPhase2(record: AssayQcRecord): AssayQcPhase2 {
  return record.phase2.rows.length ? record.phase2 : emptyPhase2(record.phase1.targetCount || 0);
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
}: {
  id: string;
  label: string;
  value: AssayQcLotSelection | null;
  lots: AssayQcLotSelection[];
  onChange: (value: AssayQcLotSelection | null) => void;
}) {
  return (
    <div className="min-w-0">
      <Label htmlFor={id} className="normal-case tracking-normal text-sm">
        {label}
      </Label>
      <InventorySearchSelect
        id={id}
        label={label}
        value={value?.lotId ?? ''}
        emptyLabel="Select lot"
        searchPlaceholder="Search material, Lab ID, batch, or catalogue…"
        options={lots.map((lot) => ({
          value: lot.lotId,
          name: lot.name,
          label: lotLabel(lot),
          searchTerms: [lot.labId, lot.batchNo, lot.manufacturerLot, lot.catalogNumber, lot.brandName, lot.expiryDate],
        }))}
        onChange={(lotId) => onChange(lots.find((lot) => lot.lotId === lotId) ?? null)}
      />
      {value ? (
        <p className="mt-1 text-xs text-muted">
          {value.name} · Lab ID {value.labId} · Batch {value.batchNo || value.manufacturerLot || '—'} · Expiry{' '}
          {value.expiryDate || '—'}
        </p>
      ) : null}
    </div>
  );
}

function InstrumentSelect({
  id,
  label,
  value,
  instruments,
  onChange,
}: {
  id: string;
  label: string;
  value: AssayQcInstrumentSelection | null;
  instruments: AssayQcInstrumentSelection[];
  onChange: (value: AssayQcInstrumentSelection | null) => void;
}) {
  return (
    <div className="min-w-0">
      <Label htmlFor={id} className="normal-case tracking-normal text-sm">
        {label}
      </Label>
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
      {value ? (
        <p className="mt-1 text-xs text-muted">
          Description {value.description} · Make {value.make || '—'} · ID No. {value.idNo}
        </p>
      ) : null}
    </div>
  );
}

function AssayQcOverview({ form }: { form: QmsFormTemplate }) {
  const toast = useToast();
  const router = useRouter();
  const query = useGetQmsAssayQcListQuery(undefined, { refetchOnMountOrArgChange: true });
  const [start, startState] = useStartQmsAssayQcMutation();
  const records = query.data?.data.records ?? [];

  async function startDraft() {
    try {
      const result = await start().unwrap();
      router.push(recordPath(result.data.id));
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to start the Assay QC draft.'));
    }
  }

  const columns: DataTableColumn<AssayQcRecord>[] = [
    { id: 'documentId', header: 'Document ID', cell: (row) => row.documentId },
    {
      id: 'assay',
      header: 'Assay',
      cell: (row) => (row.phase1.assay ? `Assay ${row.phase1.assay}` : '—'),
    },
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
          Start the Assay Specific QC worksheet, complete each phase, and close the draft at any time.
          Only you can see your drafts. After the form is complete, download it, sign it, and upload the
          signed copy.
        </p>
        <div className="flex flex-wrap gap-2">
          <QmsViewButton name={form.name} onView={(preview) => viewQmsFormTemplate(form.code, preview)} />
          <Button type="button" onClick={() => void startDraft()} disabled={startState.isLoading}>
            {startState.isLoading ? 'Starting…' : 'Start new worksheet'}
          </Button>
        </div>
      </div>
      {query.isError ? (
        <p className="text-sm">{apiErrorMessage(query.error, 'Unable to load Assay QC records.')}</p>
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
              emptyDescription="Start a new worksheet to issue a Document ID and save each phase."
            />
          </section>
          <section className="border-t border-border pt-6">
            <h2 className="mb-3 text-sm font-medium">Completed worksheets</h2>
            <QmsPreviewTable
              title="Completed worksheets"
              columns={columns}
              rows={records.filter((record) => record.status === 'completed')}
              loading={query.isLoading}
              emptyTitle="No completed worksheets"
              emptyDescription="Completed Assay QC worksheets will appear here."
            />
          </section>
        </>
      )}
    </div>
  );
}

function Phase1Form({
  phase,
  lookups,
  onChange,
}: {
  phase: AssayQcPhase1;
  lookups: AssayQcLookups;
  onChange: (phase: AssayQcPhase1) => void;
}) {
  function patch(partial: Partial<AssayQcPhase1>) {
    onChange({ ...phase, ...partial });
  }

  return (
    <div className="space-y-6">
      <Section title="Assay identification and QC activity">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="assay" className="normal-case tracking-normal text-sm">
              Assay
            </Label>
            <select
              id="assay"
              className={SELECT_CLASS}
              value={phase.assay}
              onChange={(event) => patch({ assay: event.target.value })}
            >
              <option value="">Select assay</option>
              {Array.from({ length: 9 }, (_, index) => (
                <option key={index + 1} value={String(index + 1)}>
                  Assay {index + 1}
                </option>
              ))}
            </select>
          </div>
          <div>
            <Label htmlFor="qcType" className="normal-case tracking-normal text-sm">
              QC type
            </Label>
            <Input id="qcType" value={ASSAY_QC_TYPE} readOnly />
          </div>
          <Field
            id="targetCount"
            label="No. of Targets"
            type="number"
            value={phase.targetCount ? String(phase.targetCount) : ''}
            onValue={(value) => patch({ targetCount: Number(value) || 0 })}
          />
          <Field
            id="applicableSop"
            label="Applicable SOP No. and version"
            value={phase.applicableSop}
            onValue={(applicableSop) => patch({ applicableSop })}
          />
          <Field id="qcDate" label="QC Date" type="date" value={phase.qcDate} onValue={(qcDate) => patch({ qcDate })} />
          <Field id="qcTime" label="QC Time" type="time" value={phase.qcTime} onValue={(qcTime) => patch({ qcTime })} />
          <Field
            id="monitoringPeriod"
            label="Monitoring period"
            value={phase.monitoringPeriod}
            onValue={(monitoringPeriod) => patch({ monitoringPeriod })}
          />
          <Field
            id="technician"
            label="Technician"
            value={phase.technician}
            onValue={(technician) => patch({ technician })}
          />
          <Field id="reviewer" label="Reviewer" value={phase.reviewer} onValue={(reviewer) => patch({ reviewer })} />
        </div>
      </Section>

      <Section title="Sample identification and traceability">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            id="patientLabId"
            label="Patient Lab ID"
            value={phase.patientLabId}
            onValue={(patientLabId) => patch({ patientLabId })}
          />
          <Field
            id="originalTestDate"
            label="Original Test Date"
            type="date"
            value={phase.originalTestDate}
            onValue={(originalTestDate) => patch({ originalTestDate })}
          />
          <Field
            id="genotypingBatch"
            label="Genotyping Batch"
            value={phase.genotypingBatch}
            onValue={(genotypingBatch) => patch({ genotypingBatch })}
          />
          <Field
            id="originalResults"
            label="Original reported result(s)"
            value={phase.originalResults}
            onValue={(originalResults) => patch({ originalResults })}
          />
          <div>
            <Label htmlFor="sampleType" className="normal-case tracking-normal text-sm">
              Sample type
            </Label>
            <select
              id="sampleType"
              className={SELECT_CLASS}
              value={phase.sampleType}
              onChange={(event) =>
                patch({ sampleType: event.target.value as AssayQcPhase1['sampleType'] })
              }
            >
              <option value="">Select sample type</option>
              <option value="Retained DNA">Retained DNA</option>
              <option value="Extracted DNA">Extracted DNA</option>
              <option value="Other">Other</option>
            </select>
          </div>
          {phase.sampleType === 'Other' ? (
            <Field
              id="sampleTypeOther"
              label="Other sample type"
              value={phase.sampleTypeOther}
              onValue={(sampleTypeOther) => patch({ sampleTypeOther })}
            />
          ) : null}
          <Field
            id="storageCondition"
            label="Sample storage condition"
            value={phase.storageCondition}
            onValue={(storageCondition) => patch({ storageCondition })}
          />
          <div>
            <Label htmlFor="eligibility" className="normal-case tracking-normal text-sm">
              Eligibility and sample integrity verified
            </Label>
            <select
              id="eligibility"
              className={SELECT_CLASS}
              value={phase.eligibilityVerified}
              onChange={(event) =>
                patch({ eligibilityVerified: event.target.value as AssayQcPhase1['eligibilityVerified'] })
              }
            >
              <option value="">Select</option>
              <option value="Yes">Yes</option>
              <option value="No">No</option>
            </select>
          </div>
          {phase.eligibilityVerified === 'No' ? (
            <Field
              id="eligibilityReason"
              label="Reason"
              value={phase.eligibilityReason}
              onValue={(eligibilityReason) => patch({ eligibilityReason })}
            />
          ) : null}
        </div>
      </Section>

      <Section title="Equipment, reagents and run traceability">
        <div className="space-y-4">
          {phase.instruments.map((item, index) => (
            <div key={`${item.instrumentId}-${index}`} className="grid gap-3 sm:grid-cols-[1fr_auto]">
              <InstrumentSelect
                id={`phase1-instrument-${index}`}
                label={`Instrument ${index + 1}`}
                value={item}
                instruments={lookups.instruments}
                onChange={(next) => {
                  const instruments = [...phase.instruments];
                  if (next) instruments[index] = next;
                  else instruments.splice(index, 1);
                  patch({ instruments });
                }}
              />
              <Button
                type="button"
                variant="outline"
                className="self-end"
                onClick={() => patch({ instruments: phase.instruments.filter((_, itemIndex) => itemIndex !== index) })}
              >
                Remove
              </Button>
            </div>
          ))}
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              patch({
                instruments: [
                  ...phase.instruments,
                  { instrumentId: '', description: '', make: '', idNo: '', calibrationDue: '' },
                ],
              })
            }
          >
            Add instrument
          </Button>
          <div className="grid gap-4 sm:grid-cols-3">
            <LotSelect
              id="masterMix"
              label="Master mix"
              value={phase.masterMix}
              lots={lookups.lots}
              onChange={(masterMix) => patch({ masterMix })}
            />
            <LotSelect
              id="primers"
              label="Primers"
              value={phase.primers}
              lots={lookups.lots}
              onChange={(primers) => patch({ primers })}
            />
            <LotSelect
              id="otherReagent"
              label="Other critical reagent"
              value={phase.otherReagent}
              lots={lookups.lots}
              onChange={(otherReagent) => patch({ otherReagent })}
            />
          </div>
        </div>
      </Section>

      <Section title="Pre-run and test execution checklist">
        <div className="space-y-3">
          {ASSAY_QC_CHECKLIST.map((item) => (
            <div key={item.key} className="grid gap-3 sm:grid-cols-[1.6fr_0.6fr_1fr]">
              <p className="text-sm">{item.label}</p>
              <select
                className={SELECT_CLASS}
                value={phase.checklist[item.key].answer}
                onChange={(event) =>
                  patch({
                    checklist: {
                      ...phase.checklist,
                      [item.key]: {
                        ...phase.checklist[item.key],
                        answer: event.target.value as AssayQcPhase1['checklist'][typeof item.key]['answer'],
                      },
                    },
                  })
                }
              >
                <option value="">Select</option>
                <option value="Yes">Yes</option>
                <option value="No">No</option>
                <option value="N/A">N/A</option>
              </select>
              <Input
                value={phase.checklist[item.key].remarks}
                placeholder="Remarks"
                onChange={(event) =>
                  patch({
                    checklist: {
                      ...phase.checklist,
                      [item.key]: { ...phase.checklist[item.key], remarks: event.target.value },
                    },
                  })
                }
              />
            </div>
          ))}
        </div>
      </Section>

      <Section title="Run controls and technical acceptance">
        <div className="space-y-3">
          {ASSAY_QC_RUN_CONTROLS.map((item) => (
            <div key={item.key} className="grid gap-3 sm:grid-cols-4">
              <p className="text-sm font-medium">{item.label}</p>
              <Input
                value={phase.runControls[item.key].expected}
                placeholder="Expected / SOP criterion"
                onChange={(event) =>
                  patch({
                    runControls: {
                      ...phase.runControls,
                      [item.key]: { ...phase.runControls[item.key], expected: event.target.value },
                    },
                  })
                }
              />
              <Input
                value={phase.runControls[item.key].observed}
                placeholder="Observed result"
                onChange={(event) =>
                  patch({
                    runControls: {
                      ...phase.runControls,
                      [item.key]: { ...phase.runControls[item.key], observed: event.target.value },
                    },
                  })
                }
              />
              <select
                className={SELECT_CLASS}
                value={phase.runControls[item.key].acceptable}
                onChange={(event) =>
                  patch({
                    runControls: {
                      ...phase.runControls,
                      [item.key]: {
                        ...phase.runControls[item.key],
                        acceptable: event.target.value as AssayQcPhase1['runControls'][typeof item.key]['acceptable'],
                      },
                    },
                  })
                }
              >
                <option value="">Acceptable?</option>
                <option value="Yes">Yes</option>
                <option value="No">No</option>
                <option value="N/A">N/A</option>
              </select>
            </div>
          ))}
        </div>
      </Section>
    </div>
  );
}

function Phase2Form({
  phase,
  onChange,
}: {
  phase: AssayQcPhase2;
  onChange: (phase: AssayQcPhase2) => void;
}) {
  return (
    <Section title="QC result and deviation record">
      <div className="space-y-3">
        {phase.rows.map((row, index) => (
          <div key={row.target} className="grid gap-3 sm:grid-cols-5">
            <Input
              value={row.target}
              onChange={(event) => {
                const rows = [...phase.rows];
                rows[index] = { ...row, target: event.target.value };
                onChange({ ...phase, rows });
              }}
            />
            <Input
              value={row.originalResult}
              placeholder="Original result"
              onChange={(event) => {
                const rows = [...phase.rows];
                rows[index] = { ...row, originalResult: event.target.value };
                onChange({ ...phase, rows });
              }}
            />
            <Input
              value={row.qcResult}
              placeholder="QC result"
              onChange={(event) => {
                const rows = [...phase.rows];
                rows[index] = { ...row, qcResult: event.target.value };
                onChange({ ...phase, rows });
              }}
            />
            <select
              className={SELECT_CLASS}
              value={row.concordant}
              onChange={(event) => {
                const rows = [...phase.rows];
                rows[index] = { ...row, concordant: event.target.value as 'Yes' | 'No' | '' };
                onChange({ ...phase, rows });
              }}
            >
              <option value="">Concordant?</option>
              <option value="Yes">Yes</option>
              <option value="No">No</option>
            </select>
            <Input
              value={row.rawDataReference}
              placeholder="Raw data / file reference"
              onChange={(event) => {
                const rows = [...phase.rows];
                rows[index] = { ...row, rawDataReference: event.target.value };
                onChange({ ...phase, rows });
              }}
            />
          </div>
        ))}
        <Field
          id="deviation"
          label="Deviation record"
          value={phase.deviation}
          onValue={(deviation) => onChange({ ...phase, deviation })}
        />
      </div>
    </Section>
  );
}

function Phase3Form({
  phase,
  lookups,
  onChange,
}: {
  phase: AssayQcPhase3;
  lookups: AssayQcLookups;
  onChange: (phase: AssayQcPhase3) => void;
}) {
  return (
    <div className="space-y-6">
      <Section title="Sample details">
        <div className="space-y-3">
          {phase.samples.map((row, index) => (
            <div key={row.sampleNo} className="grid gap-3 sm:grid-cols-5">
              <Input value={row.sampleNo} readOnly />
              <Input
                value={row.sample}
                placeholder="Sample"
                onChange={(event) => {
                  const samples = [...phase.samples];
                  samples[index] = { ...row, sample: event.target.value };
                  onChange({ ...phase, samples });
                }}
              />
              <Input
                value={row.sampleType}
                placeholder="Sample type"
                onChange={(event) => {
                  const samples = [...phase.samples];
                  samples[index] = { ...row, sampleType: event.target.value };
                  onChange({ ...phase, samples });
                }}
              />
              <Input
                type="date"
                value={row.date}
                onChange={(event) => {
                  const samples = [...phase.samples];
                  samples[index] = { ...row, date: event.target.value };
                  onChange({ ...phase, samples });
                }}
              />
              <Input
                value={row.remarks}
                placeholder="Remarks"
                onChange={(event) => {
                  const samples = [...phase.samples];
                  samples[index] = { ...row, remarks: event.target.value };
                  onChange({ ...phase, samples });
                }}
              />
            </div>
          ))}
        </div>
      </Section>
      <Section title="Protocol">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field
            id="protocolDuration"
            label="Protocol duration"
            value={phase.protocolDuration}
            onValue={(protocolDuration) => onChange({ ...phase, protocolDuration })}
          />
          <Field
            id="startTime"
            label="Start time"
            type="time"
            value={phase.startTime}
            onValue={(startTime) => onChange({ ...phase, startTime })}
          />
          <Field
            id="endTime"
            label="End time"
            type="time"
            value={phase.endTime}
            onValue={(endTime) => onChange({ ...phase, endTime })}
          />
        </div>
        <div>
          <Label htmlFor="protocolNotes" className="normal-case tracking-normal text-sm">
            Protocol
          </Label>
          <textarea
            id="protocolNotes"
            className="min-h-28 w-full rounded border border-border bg-background px-3 py-2 text-sm"
            value={phase.protocolNotes}
            onChange={(event) => onChange({ ...phase, protocolNotes: event.target.value })}
          />
        </div>
      </Section>
      <Section title="Materials required">
        <div className="space-y-3">
          {phase.materials.map((item, index) => (
            <LotSelect
              key={`${item.lotId}-${index}`}
              id={`material-${index}`}
              label={`Material ${index + 1}`}
              value={item.lotId ? item : null}
              lots={lookups.lots}
              onChange={(next) => {
                const materials = [...phase.materials];
                if (next) materials[index] = next;
                else materials.splice(index, 1);
                onChange({ ...phase, materials });
              }}
            />
          ))}
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              onChange({
                ...phase,
                materials: [
                  ...phase.materials,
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
            Add material lot
          </Button>
        </div>
      </Section>
      <Section title="Plasticware">
        <div className="space-y-3">
          {phase.plastics.map((item, index) => (
            <div key={`${item.stockId}-${index}`}>
              <Label htmlFor={`plastic-${index}`} className="normal-case tracking-normal text-sm">
                Plasticware {index + 1}
              </Label>
              <InventorySearchSelect
                id={`plastic-${index}`}
                label={`Plasticware ${index + 1}`}
                value={item.stockId}
                emptyLabel="Select plasticware"
                searchPlaceholder="Search plasticware, stock code, size, or manufacturer…"
                options={lookups.plastics.map((stock) => ({
                  value: stock.stockId,
                  name: stock.name,
                  size: stock.sizeLabel,
                  label: plasticLabel(stock),
                  searchTerms: [stock.stockCode, stock.manufacturer, stock.brandName, stock.catalogNumber],
                }))}
                onChange={(stockId) => {
                  const plastics = [...phase.plastics];
                  const next = lookups.plastics.find((stock) => stock.stockId === stockId);
                  if (next) plastics[index] = next;
                  else plastics.splice(index, 1);
                  onChange({ ...phase, plastics });
                }}
              />
            </div>
          ))}
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              onChange({
                ...phase,
                plastics: [
                  ...phase.plastics,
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
        </div>
      </Section>
      <Section title="Instruments">
        <div className="space-y-3">
          {phase.instruments.map((item, index) => (
            <InstrumentSelect
              key={`${item.instrumentId}-${index}`}
              id={`phase3-instrument-${index}`}
              label={`Instrument ${index + 1}`}
              value={item.instrumentId ? item : null}
              instruments={lookups.instruments}
              onChange={(next) => {
                const instruments = [...phase.instruments];
                if (next) instruments[index] = next;
                else instruments.splice(index, 1);
                onChange({ ...phase, instruments });
              }}
            />
          ))}
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              onChange({
                ...phase,
                instruments: [
                  ...phase.instruments,
                  { instrumentId: '', description: '', make: '', idNo: '', calibrationDue: '' },
                ],
              })
            }
          >
            Add instrument
          </Button>
        </div>
      </Section>
    </div>
  );
}

function AssayQcDetail({ id, form }: { id: string; form: QmsFormTemplate }) {
  const toast = useToast();
  const router = useRouter();
  const query = useGetQmsAssayQcQuery(id, { refetchOnMountOrArgChange: true });
  const lookupsQuery = useGetQmsAssayQcLookupsQuery(undefined, { refetchOnMountOrArgChange: true });
  const [save, saveState] = useSaveQmsAssayQcMutation();
  const [complete, completeState] = useCompleteQmsAssayQcMutation();
  const [createUpload] = useCreateQmsAssayQcImageUploadMutation();
  const [completeUpload] = useCompleteQmsAssayQcImageMutation();
  const [deleteImage] = useDeleteQmsAssayQcImageMutation();
  const record = query.currentData?.data;
  const lookups = lookupsQuery.data?.data;
  const [phase, setPhase] = useState(1);
  const [phase1, setPhase1] = useState<AssayQcPhase1 | null>(null);
  const [phase2, setPhase2] = useState<AssayQcPhase2 | null>(null);
  const [phase3, setPhase3] = useState<AssayQcPhase3 | null>(null);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [uploadLabel, setUploadLabel] = useState('');
  const [closeOpen, setCloseOpen] = useState(false);

  useEffect(() => {
    if (!record) return;
    setPhase1(record.phase1);
    setPhase2(savedPhase2(record));
    setPhase3(record.phase3);
    setPhase(record.status === 'completed' ? 4 : Math.min(record.completedPhase + 1, 4));
  }, [record]);

  const currentPhase2 = useMemo(() => {
    if (!phase1 || !phase2) return phase2;
    if (phase2.rows.length === phase1.targetCount) return phase2;
    const next = emptyPhase2(phase1.targetCount || 0);
    next.deviation = phase2.deviation;
    next.rows = next.rows.map((row, index) => phase2.rows[index] ?? row);
    return next;
  }, [phase1, phase2]);

  if (query.isError) {
    return <p className="text-sm">{apiErrorMessage(query.error, 'Unable to load this worksheet.')}</p>;
  }
  if (!record || !phase1 || !phase2 || !phase3 || !lookups) {
    return <p className="text-sm text-muted">Loading worksheet…</p>;
  }
  const currentRecord = record;
  const busy = saveState.isLoading || completeState.isLoading || uploading;
  const hasUnsavedChanges =
    !sameValue(phase1, record.phase1) ||
    !sameValue(currentPhase2, savedPhase2(record)) ||
    !sameValue(phase3, record.phase3);

  async function persist(completePhase?: 1 | 2 | 3) {
    const body: Record<string, unknown> = { phase1 };
    if (currentRecord.completedPhase >= 1 || completePhase === 2 || phase >= 2) {
      body.phase2 = currentPhase2;
    }
    if (currentRecord.completedPhase >= 2 || completePhase === 3 || phase >= 3) {
      body.phase3 = phase3;
    }
    if (completePhase) body.completePhase = completePhase;
    const result = await save({
      id: currentRecord.id,
      body,
    }).unwrap();
    setPhase1(result.data.phase1);
    setPhase2(result.data.phase2);
    setPhase3(result.data.phase3);
    return result.data;
  }

  async function completeCurrentPhase() {
    try {
      const saved = await persist(phase as 1 | 2 | 3);
      setPhase(Math.min(saved.completedPhase + 1, 4));
      toast.success(`Phase ${phase} saved.`);
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to complete this phase.'));
    }
  }

  function closeDraft() {
    if (hasUnsavedChanges) {
      setCloseOpen(true);
      return;
    }
    router.push(BASE_PATH);
  }

  function eraseUnsavedAndClose() {
    setCloseOpen(false);
    router.push(BASE_PATH);
  }

  async function uploadImages(files: FileList | null, input: HTMLInputElement) {
    if (!files?.length || uploading) return;
    const selected = Array.from(files);
    setUploading(true);
    try {
      for (const [index, file] of selected.entries()) {
        setUploadLabel(
          selected.length > 1
            ? `Uploading image ${index + 1} of ${selected.length}…`
            : 'Uploading image…',
        );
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
      }
      toast.success(selected.length > 1 ? 'Images uploaded.' : 'Image uploaded.');
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to upload the image.'));
    } finally {
      setUploading(false);
      setUploadLabel('');
      input.value = '';
    }
  }

  async function download() {
    setDownloading(true);
    try {
      await downloadQmsAssayQc(currentRecord.id, currentRecord.documentId);
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to download the worksheet.'));
    } finally {
      setDownloading(false);
    }
  }

  async function finishForm() {
    try {
      await persist();
      await complete(currentRecord.id).unwrap();
      toast.success('Assay QC worksheet completed.');
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to complete the worksheet.'));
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

      {record.status === 'draft' ? (
        <div className="flex flex-wrap gap-2">
          {[1, 2, 3, 4].map((item) => (
            <Button
              key={item}
              type="button"
              size="sm"
              variant={phase === item ? 'primary' : 'outline'}
              disabled={item > record.completedPhase + 1}
              onClick={() => setPhase(item)}
            >
              Phase {item}
            </Button>
          ))}
        </div>
      ) : null}

      {record.status === 'completed' ? (
        <Section title="Signed document">
          <p className="text-sm text-muted">
            {record.uploaded
              ? 'The signed copy of this worksheet has been uploaded to the department documents.'
              : 'Download the report, obtain the signatures, and upload the signed PDF or photo.'}
          </p>
          <div className="flex flex-wrap gap-3">
            <QmsViewButton
              name={record.documentId}
              onView={(preview) => viewQmsAssayQcReport(record.id, preview)}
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

      {record.status === 'draft' && phase === 1 ? (
        <Phase1Form phase={phase1} lookups={lookups} onChange={setPhase1} />
      ) : null}
      {record.status === 'draft' && phase === 2 && currentPhase2 ? (
        <Phase2Form phase={currentPhase2} onChange={setPhase2} />
      ) : null}
      {record.status === 'draft' && phase === 3 ? (
        <Phase3Form phase={phase3} lookups={lookups} onChange={setPhase3} />
      ) : null}
      {record.status === 'draft' && phase === 4 ? (
        <Section
          title="Labelled images"
          description="Upload every labelled gel or result image. Each image is added as its own page in the combined PDF."
        >
          <Input
            type="file"
            accept="image/png,image/jpeg"
            multiple
            disabled={uploading}
            onChange={(event) => void uploadImages(event.target.files, event.currentTarget)}
          />
          {uploading ? (
            <p className="flex items-center gap-2 text-sm text-muted">
              <ThreeDotsSpinner size="sm" label="Uploading image" />
              {uploadLabel}
            </p>
          ) : null}
          <ul className="space-y-2 text-sm">
            {record.images.map((image) => (
              <li key={image.id} className="flex items-center justify-between gap-3">
                <span>
                  {image.sortOrder}. {image.fileName}
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={uploading}
                  onClick={() => void deleteImage({ id: record.id, imageId: image.id })}
                >
                  Remove
                </Button>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {record.status === 'draft' ? (
          <>
            {phase < 4 ? (
              <Button
                type="button"
                loading={saveState.isLoading}
                disabled={busy}
                onClick={() => void completeCurrentPhase()}
              >
                {saveState.isLoading ? 'Saving…' : `Complete phase ${phase}`}
              </Button>
            ) : (
              <Button
                type="button"
                loading={saveState.isLoading || completeState.isLoading}
                disabled={busy}
                onClick={() => void finishForm()}
              >
                {saveState.isLoading || completeState.isLoading ? 'Completing…' : 'Complete worksheet'}
              </Button>
            )}
            <Button type="button" variant="outline" disabled={busy} onClick={closeDraft}>
              Close
            </Button>
          </>
        ) : (
          <Button asChild variant="outline">
            <Link href={BASE_PATH}>Back to worksheets</Link>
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
          <DialogTitle>Close this worksheet?</DialogTitle>
          <DialogDescription>
            Continue keeps working on this form. Erase discards the unsaved changes on this screen,
            keeps the last saved draft, and closes.
          </DialogDescription>
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setCloseOpen(false)}>
              Continue
            </Button>
            <Button type="button" onClick={eraseUnsavedAndClose}>
              Erase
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

function AssayQcContent({ form }: { form: QmsFormTemplate }) {
  const searchParams = useSearchParams();
  const recordId = searchParams.get('record');
  return (
    <>
      <PageHeader kicker="QMS" title={form.name} />
      {recordId ? <AssayQcDetail id={recordId} form={form} /> : <AssayQcOverview form={form} />}
    </>
  );
}

export function QmsAssayQcPage({ form }: { form: QmsFormTemplate }) {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Loading Assay QC…</p>}>
      <AssayQcContent form={form} />
    </Suspense>
  );
}
