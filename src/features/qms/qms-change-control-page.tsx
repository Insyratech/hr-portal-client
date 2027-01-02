'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState, type ReactNode } from 'react';
import type { DataTableColumn } from '@/components/dashboard/data-table';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { apiErrorMessage } from '@/lib/api-error';
import { formatIstDateTime } from '@/lib/ist-format';
import {
  useCompleteQmsChangeControlMutation,
  useGetQmsChangeControlListQuery,
  useGetQmsChangeControlLookupsQuery,
  useGetQmsChangeControlQuery,
  useSaveQmsChangeControlMutation,
  useStartQmsChangeControlMutation,
} from '@/store/api/api';
import type { QmsFormTemplate } from '@/types/api';
import { downloadQmsChangeControl } from './download-qms-form';
import { QmsPreviewTable } from './qms-preview-table';
import { QmsViewButton } from './qms-view-button';
import { UploadCompletedAudit } from './qms-uploaded-documents';
import { viewQmsChangeControlForm, viewQmsFormTemplate } from './view-qms-document';
import {
  CHANGE_CONTROL_CHECKS,
  CHANGE_CONTROL_CODE,
  CHANGE_CONTROL_IMPACT_AREAS,
  CHANGE_CONTROL_MAX_ACTION_ROWS,
  emptyChangeControlActionRow,
  type ChangeControlLookups,
  type ChangeControlPayload,
  type ChangeControlRecord,
} from './qms-change-control-types';

const BASE_PATH = `/qms/forms/${CHANGE_CONTROL_CODE}`;
const SELECT_CLASS = 'h-10 w-full rounded border border-border bg-background px-3 text-sm';
const TEXTAREA_CLASS = 'min-h-24 w-full rounded border border-border bg-background px-3 py-2 text-sm';

function recordPath(id: string) {
  return `${BASE_PATH}?record=${encodeURIComponent(id)}`;
}

function statusLabel(record: ChangeControlRecord) {
  if (record.status === 'draft') return 'Draft';
  return record.uploaded ? 'Signed copy uploaded' : 'Awaiting signed copy';
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-4 rounded border border-border p-4 sm:p-5">
      <h2 className="text-sm font-semibold uppercase tracking-wide">{title}</h2>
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

function Choice({
  name,
  value,
  options,
  disabled,
  onChange,
}: {
  name: string;
  value: string;
  options: readonly string[];
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-4 pt-2">
      {options.map((option) => (
        <label key={option} className="flex items-center gap-2 text-sm">
          <input
            type="radio"
            name={name}
            checked={value === option}
            disabled={disabled}
            onChange={() => onChange(option)}
          />
          {option}
        </label>
      ))}
    </div>
  );
}

function ChangeControlOverview({ form }: { form: QmsFormTemplate }) {
  const toast = useToast();
  const router = useRouter();
  const query = useGetQmsChangeControlListQuery(undefined, { refetchOnMountOrArgChange: true });
  const [start, startState] = useStartQmsChangeControlMutation();
  const records = query.data?.data.records ?? [];

  async function startDraft() {
    try {
      const result = await start().unwrap();
      router.push(recordPath(result.data.id));
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to start the change control form.'));
    }
  }

  const columns: DataTableColumn<ChangeControlRecord>[] = [
    { id: 'documentId', header: 'Document ID', cell: (row) => row.documentId },
    { id: 'title', header: 'Change title', cell: (row) => row.payload.changeTitle || '—' },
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
          Start the change control form, save the draft, and close it at any time. Only you can see
          your drafts. Complete the form to issue the Document ID, then download and upload the
          signed copy.
        </p>
        <div className="flex flex-wrap gap-2">
          <QmsViewButton name={form.name} onView={(preview) => viewQmsFormTemplate(form.code, preview)} />
          <Button type="button" onClick={() => void startDraft()} disabled={startState.isLoading}>
            {startState.isLoading ? 'Starting…' : 'Start form'}
          </Button>
        </div>
      </div>
      {query.isError ? (
        <p className="text-sm">{apiErrorMessage(query.error, 'Unable to load change control forms.')}</p>
      ) : null}
      <QmsPreviewTable
        title="Change control forms"
        columns={columns}
        rows={records}
        loading={query.isLoading}
        emptyTitle="No change control forms yet"
        emptyDescription="Saved change control forms will appear here."
      />
    </div>
  );
}

function ChangeControlForm({
  payload,
  lookups,
  readOnly,
  onChange,
}: {
  payload: ChangeControlPayload;
  lookups: ChangeControlLookups;
  readOnly: boolean;
  onChange: (payload: ChangeControlPayload) => void;
}) {
  const selectedReference = lookups.references.some((item) => item.fileNumber === payload.refId)
    ? payload.refId
    : '';

  function patch(next: Partial<ChangeControlPayload>) {
    onChange({ ...payload, ...next });
  }

  return (
    <div className="space-y-6">
      <Section title="Form details">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="refIdSelect" label="Choose Ref ID">
            <select
              id="refIdSelect"
              className={SELECT_CLASS}
              disabled={readOnly}
              value={selectedReference}
              onChange={(event) => patch({ refId: event.target.value })}
            >
              <option value="">Select a QA & QC File ID</option>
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
        </div>
      </Section>

      <Section title="1. Change request">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="requestedBy" label="Requested by">
            <Input
              id="requestedBy"
              value={payload.requestedBy}
              readOnly={readOnly}
              onChange={(event) => patch({ requestedBy: event.target.value })}
            />
          </Field>
          <Field id="requestDate" label="Request date">
            <Input
              id="requestDate"
              type="date"
              value={payload.requestDate}
              readOnly={readOnly}
              onChange={(event) => patch({ requestDate: event.target.value })}
            />
          </Field>
        </div>
        <Field id="changeTitle" label="Change title">
          <Input
            id="changeTitle"
            value={payload.changeTitle}
            readOnly={readOnly}
            onChange={(event) => patch({ changeTitle: event.target.value })}
          />
        </Field>
        <Field id="affectedItem" label="Affected item, document or equipment ID and current revision">
          <textarea
            id="affectedItem"
            className={TEXTAREA_CLASS}
            value={payload.affectedItem}
            readOnly={readOnly}
            onChange={(event) => patch({ affectedItem: event.target.value })}
          />
        </Field>
        <Field id="changeType" label="Change type">
          <Choice
            name="changeType"
            value={payload.changeType}
            options={['Permanent', 'Temporary']}
            disabled={readOnly}
            onChange={(value) => patch({ changeType: value as ChangeControlPayload['changeType'] })}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="temporaryUntil" label="Temporary until">
            <Input
              id="temporaryUntil"
              type="date"
              value={payload.temporaryUntil}
              readOnly={readOnly}
              onChange={(event) => patch({ temporaryUntil: event.target.value })}
            />
          </Field>
          <Field id="proposedImplementationDate" label="Proposed implementation date">
            <Input
              id="proposedImplementationDate"
              type="date"
              value={payload.proposedImplementationDate}
              readOnly={readOnly}
              onChange={(event) => patch({ proposedImplementationDate: event.target.value })}
            />
          </Field>
        </div>
        <Field id="currentPractice" label="Current practice">
          <textarea
            id="currentPractice"
            className={TEXTAREA_CLASS}
            value={payload.currentPractice}
            readOnly={readOnly}
            onChange={(event) => patch({ currentPractice: event.target.value })}
          />
        </Field>
        <Field id="proposedChange" label="Proposed change">
          <textarea
            id="proposedChange"
            className={TEXTAREA_CLASS}
            value={payload.proposedChange}
            readOnly={readOnly}
            onChange={(event) => patch({ proposedChange: event.target.value })}
          />
        </Field>
        <Field id="reason" label="Reason for change and supporting evidence">
          <textarea
            id="reason"
            className={TEXTAREA_CLASS}
            value={payload.reason}
            readOnly={readOnly}
            onChange={(event) => patch({ reason: event.target.value })}
          />
        </Field>
      </Section>

      <Section title="2. Impact and risk assessment">
        {CHANGE_CONTROL_IMPACT_AREAS.map((area) => {
          const row = payload.impacts.find((item) => item.key === area.key);
          return (
            <div key={area.key} className="grid gap-3 rounded border border-border p-3 sm:grid-cols-2">
              <Field id={`${area.key}-impact`} label={area.label}>
                <Choice
                  name={`${area.key}-impact`}
                  value={row?.impact ?? ''}
                  options={['Yes', 'No']}
                  disabled={readOnly}
                  onChange={(value) =>
                    patch({
                      impacts: payload.impacts.map((item) =>
                        item.key === area.key
                          ? { ...item, impact: value as 'Yes' | 'No' }
                          : item,
                      ),
                    })
                  }
                />
              </Field>
              <Field id={`${area.key}-details`} label="Impact details or reference">
                <Input
                  id={`${area.key}-details`}
                  value={row?.details ?? ''}
                  readOnly={readOnly}
                  onChange={(event) =>
                    patch({
                      impacts: payload.impacts.map((item) =>
                        item.key === area.key ? { ...item, details: event.target.value } : item,
                      ),
                    })
                  }
                />
              </Field>
            </div>
          );
        })}
        <Field id="identifiedRisks" label="Identified risks, controls and remaining risk after controls">
          <textarea
            id="identifiedRisks"
            className={TEXTAREA_CLASS}
            value={payload.identifiedRisks}
            readOnly={readOnly}
            onChange={(event) => patch({ identifiedRisks: event.target.value })}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="riskRating" label="Risk rating after controls">
            <Choice
              name="riskRating"
              value={payload.riskRating}
              options={['Low', 'Medium', 'High']}
              disabled={readOnly}
              onChange={(value) => patch({ riskRating: value as ChangeControlPayload['riskRating'] })}
            />
          </Field>
          <Field id="riskAssessmentRef" label="Risk assessment ref.">
            <Input
              id="riskAssessmentRef"
              value={payload.riskAssessmentRef}
              readOnly={readOnly}
              onChange={(event) => patch({ riskAssessmentRef: event.target.value })}
            />
          </Field>
        </div>
      </Section>

      <Section title="3. Review and authorization before implementation">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="departmentHeadName" label="Department head name">
            <Input
              id="departmentHeadName"
              value={payload.departmentHeadName}
              readOnly={readOnly}
              onChange={(event) => patch({ departmentHeadName: event.target.value })}
            />
          </Field>
          <Field id="departmentHeadDate" label="Department head date">
            <Input
              id="departmentHeadDate"
              type="date"
              value={payload.departmentHeadDate}
              readOnly={readOnly}
              onChange={(event) => patch({ departmentHeadDate: event.target.value })}
            />
          </Field>
          <Field id="qaApproverName" label="QA approver name">
            <Input
              id="qaApproverName"
              value={payload.qaApproverName}
              readOnly={readOnly}
              onChange={(event) => patch({ qaApproverName: event.target.value })}
            />
          </Field>
          <Field id="qaApproverDate" label="QA approver date">
            <Input
              id="qaApproverDate"
              type="date"
              value={payload.qaApproverDate}
              readOnly={readOnly}
              onChange={(event) => patch({ qaApproverDate: event.target.value })}
            />
          </Field>
        </div>
        <Field id="decision" label="Decision">
          <Choice
            name="decision"
            value={payload.decision}
            options={['Approved', 'Rejected', 'Returned for revision']}
            disabled={readOnly}
            onChange={(value) => patch({ decision: value as ChangeControlPayload['decision'] })}
          />
        </Field>
        <Field id="decisionReason" label="Conditions or reason for decision">
          <textarea
            id="decisionReason"
            className={TEXTAREA_CLASS}
            value={payload.decisionReason}
            readOnly={readOnly}
            onChange={(event) => patch({ decisionReason: event.target.value })}
          />
        </Field>
      </Section>

      <Section title="4. Implementation plan and completion record">
        {payload.actions.map((row, index) => (
          <div key={index} className="grid gap-3 rounded border border-border p-3 sm:grid-cols-2">
            <Field id={`action-${index}`} label={`Action required ${index + 1}`}>
              <Input
                id={`action-${index}`}
                value={row.action}
                readOnly={readOnly}
                onChange={(event) =>
                  patch({
                    actions: payload.actions.map((item, itemIndex) =>
                      itemIndex === index ? { ...item, action: event.target.value } : item,
                    ),
                  })
                }
              />
            </Field>
            <Field id={`owner-${index}`} label="Owner">
              <Input
                id={`owner-${index}`}
                value={row.owner}
                readOnly={readOnly}
                onChange={(event) =>
                  patch({
                    actions: payload.actions.map((item, itemIndex) =>
                      itemIndex === index ? { ...item, owner: event.target.value } : item,
                    ),
                  })
                }
              />
            </Field>
            <Field id={`due-${index}`} label="Due date">
              <Input
                id={`due-${index}`}
                type="date"
                value={row.dueDate}
                readOnly={readOnly}
                onChange={(event) =>
                  patch({
                    actions: payload.actions.map((item, itemIndex) =>
                      itemIndex === index ? { ...item, dueDate: event.target.value } : item,
                    ),
                  })
                }
              />
            </Field>
            <Field id={`completed-${index}`} label="Date completed / evidence ref.">
              <Input
                id={`completed-${index}`}
                value={row.completed}
                readOnly={readOnly}
                onChange={(event) =>
                  patch({
                    actions: payload.actions.map((item, itemIndex) =>
                      itemIndex === index ? { ...item, completed: event.target.value } : item,
                    ),
                  })
                }
              />
            </Field>
          </div>
        ))}
        {!readOnly && payload.actions.length < CHANGE_CONTROL_MAX_ACTION_ROWS ? (
          <Button
            type="button"
            variant="outline"
            onClick={() => patch({ actions: [...payload.actions, emptyChangeControlActionRow()] })}
          >
            Add action
          </Button>
        ) : null}
        <Field id="acceptanceCriteria" label="Acceptance criteria and verification method">
          <textarea
            id="acceptanceCriteria"
            className={TEXTAREA_CLASS}
            value={payload.acceptanceCriteria}
            readOnly={readOnly}
            onChange={(event) => patch({ acceptanceCriteria: event.target.value })}
          />
        </Field>
        <Field id="reversalPlan" label="Reversal plan and restoration date, or reason if not applicable">
          <textarea
            id="reversalPlan"
            className={TEXTAREA_CLASS}
            value={payload.reversalPlan}
            readOnly={readOnly}
            onChange={(event) => patch({ reversalPlan: event.target.value })}
          />
        </Field>
      </Section>

      <Section title="5. Implementation verification">
        {CHANGE_CONTROL_CHECKS.map((check) => {
          const row = payload.checks.find((item) => item.key === check.key);
          return (
            <div key={check.key} className="grid gap-3 rounded border border-border p-3 sm:grid-cols-2">
              <Field id={`${check.key}-status`} label={check.label}>
                <Choice
                  name={`${check.key}-status`}
                  value={row?.status ?? ''}
                  options={['Done', 'N/A']}
                  disabled={readOnly}
                  onChange={(value) =>
                    patch({
                      checks: payload.checks.map((item) =>
                        item.key === check.key ? { ...item, status: value as 'Done' | 'N/A' } : item,
                      ),
                    })
                  }
                />
              </Field>
              <Field id={`${check.key}-remarks`} label="Record reference or remarks">
                <Input
                  id={`${check.key}-remarks`}
                  value={row?.remarks ?? ''}
                  readOnly={readOnly}
                  onChange={(event) =>
                    patch({
                      checks: payload.checks.map((item) =>
                        item.key === check.key ? { ...item, remarks: event.target.value } : item,
                      ),
                    })
                  }
                />
              </Field>
            </div>
          );
        })}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="implementedBy" label="Implemented by">
            <Input
              id="implementedBy"
              value={payload.implementedBy}
              readOnly={readOnly}
              onChange={(event) => patch({ implementedBy: event.target.value })}
            />
          </Field>
          <Field id="actualImplementationDate" label="Actual implementation date">
            <Input
              id="actualImplementationDate"
              type="date"
              value={payload.actualImplementationDate}
              readOnly={readOnly}
              onChange={(event) => patch({ actualImplementationDate: event.target.value })}
            />
          </Field>
        </div>
        <Field id="deviations" label="Deviations, outstanding actions or linked corrective action No.">
          <textarea
            id="deviations"
            className={TEXTAREA_CLASS}
            value={payload.deviations}
            readOnly={readOnly}
            onChange={(event) => patch({ deviations: event.target.value })}
          />
        </Field>
      </Section>

      <Section title="6. Effectiveness review and QA closure">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="reviewDueDate" label="Review due date">
            <Input
              id="reviewDueDate"
              type="date"
              value={payload.reviewDueDate}
              readOnly={readOnly}
              onChange={(event) => patch({ reviewDueDate: event.target.value })}
            />
          </Field>
          <Field id="actualReviewDate" label="Actual review date">
            <Input
              id="actualReviewDate"
              type="date"
              value={payload.actualReviewDate}
              readOnly={readOnly}
              onChange={(event) => patch({ actualReviewDate: event.target.value })}
            />
          </Field>
        </div>
        <Field id="reviewResults" label="Results against acceptance criteria and evidence reference">
          <textarea
            id="reviewResults"
            className={TEXTAREA_CLASS}
            value={payload.reviewResults}
            readOnly={readOnly}
            onChange={(event) => patch({ reviewResults: event.target.value })}
          />
        </Field>
        <Field id="outcome" label="Outcome">
          <Choice
            name="outcome"
            value={payload.outcome}
            options={['Effective', 'Ineffective', 'Further review required']}
            disabled={readOnly}
            onChange={(value) => patch({ outcome: value as ChangeControlPayload['outcome'] })}
          />
        </Field>
        <Field id="followUp" label="Follow-up action, owner and due date, if required">
          <textarea
            id="followUp"
            className={TEXTAREA_CLASS}
            value={payload.followUp}
            readOnly={readOnly}
            onChange={(event) => patch({ followUp: event.target.value })}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="verifiedBy" label="Verified by">
            <Input
              id="verifiedBy"
              value={payload.verifiedBy}
              readOnly={readOnly}
              onChange={(event) => patch({ verifiedBy: event.target.value })}
            />
          </Field>
          <Field id="verifiedDate" label="Verification date">
            <Input
              id="verifiedDate"
              type="date"
              value={payload.verifiedDate}
              readOnly={readOnly}
              onChange={(event) => patch({ verifiedDate: event.target.value })}
            />
          </Field>
        </div>
        <Field id="qaDecision" label="QA decision">
          <Choice
            name="qaDecision"
            value={payload.qaDecision}
            options={['Closed', 'Remains open']}
            disabled={readOnly}
            onChange={(value) => patch({ qaDecision: value as ChangeControlPayload['qaDecision'] })}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="nextReviewDate" label="Next review date, if open">
            <Input
              id="nextReviewDate"
              type="date"
              value={payload.nextReviewDate}
              readOnly={readOnly}
              onChange={(event) => patch({ nextReviewDate: event.target.value })}
            />
          </Field>
          <Field id="qaName" label="QA name">
            <Input
              id="qaName"
              value={payload.qaName}
              readOnly={readOnly}
              onChange={(event) => patch({ qaName: event.target.value })}
            />
          </Field>
          <Field id="qaDecisionDate" label="Decision date">
            <Input
              id="qaDecisionDate"
              type="date"
              value={payload.qaDecisionDate}
              readOnly={readOnly}
              onChange={(event) => patch({ qaDecisionDate: event.target.value })}
            />
          </Field>
        </div>
      </Section>
    </div>
  );
}

function ChangeControlDetail({ id, form }: { id: string; form: QmsFormTemplate }) {
  const toast = useToast();
  const router = useRouter();
  const query = useGetQmsChangeControlQuery(id, { refetchOnMountOrArgChange: true });
  const lookupsQuery = useGetQmsChangeControlLookupsQuery();
  const [save, saveState] = useSaveQmsChangeControlMutation();
  const [complete, completeState] = useCompleteQmsChangeControlMutation();
  const record = query.data?.data;
  const lookups = lookupsQuery.data?.data;
  const [payload, setPayload] = useState<ChangeControlPayload | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [closeOpen, setCloseOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);

  useEffect(() => {
    if (record) setPayload(record.payload);
  }, [record]);

  if (query.isError) {
    return <p className="text-sm">{apiErrorMessage(query.error, 'Unable to load this change control form.')}</p>;
  }
  if (lookupsQuery.isError) {
    return <p className="text-sm">{apiErrorMessage(lookupsQuery.error, 'Unable to load Ref ID choices.')}</p>;
  }
  if (!record || !payload || !lookups) {
    return <p className="text-sm text-muted">Loading change control form…</p>;
  }

  const currentRecord = record;
  const currentPayload = payload;
  const busy = saveState.isLoading || completeState.isLoading;
  const readOnly = record.status === 'completed';
  const hasUnsavedChanges = JSON.stringify(currentPayload) !== JSON.stringify(record.payload);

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
      toast.error(apiErrorMessage(cause, 'Unable to save the change control form.'));
    }
  }

  async function finishForm() {
    try {
      if (hasUnsavedChanges) await persist();
      const result = await complete({ id: currentRecord.id, body: currentPayload }).unwrap();
      setPayload(result.data.payload);
      setUploadOpen(true);
      toast.success('Change control form completed.');
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to complete the change control form.'));
    }
  }

  async function download() {
    setDownloading(true);
    try {
      if (!readOnly && hasUnsavedChanges) await persist();
      await downloadQmsChangeControl(currentRecord.id, currentRecord.documentId);
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to download the change control form.'));
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm">
          <p>File ID {record.fileNumber}</p>
          <p>Document ID {record.documentId}</p>
          <p>Change control No. {record.documentId}</p>
        </div>
        <QmsViewButton
          name={record.documentId}
          onView={(preview) => viewQmsChangeControlForm(record.id, preview)}
        />
      </div>
      <ChangeControlForm payload={payload} lookups={lookups} readOnly={readOnly} onChange={setPayload} />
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
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => (hasUnsavedChanges ? setCloseOpen(true) : router.push(BASE_PATH))}
            >
              Close
            </Button>
          </>
        ) : (
          <>
            <Button type="button" variant="outline" disabled={downloading} onClick={() => void download()}>
              {downloading ? 'Downloading…' : 'Download'}
            </Button>
            <Button type="button" onClick={() => setUploadOpen(true)}>
              Upload signed copy
            </Button>
            <Button asChild variant="outline">
              <Link href={BASE_PATH}>Back to forms</Link>
            </Button>
          </>
        )}
      </div>
      <Dialog open={closeOpen} onOpenChange={(open) => !open && setCloseOpen(false)}>
        <DialogContent>
          <DialogTitle>Close this form?</DialogTitle>
          <DialogDescription>Continue keeps working on this form. Close keeps the last saved draft.</DialogDescription>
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

function ChangeControlContent({ form }: { form: QmsFormTemplate }) {
  const searchParams = useSearchParams();
  const recordId = searchParams.get('record');
  return (
    <>
      <PageHeader kicker="QMS" title={form.name} />
      {recordId ? <ChangeControlDetail id={recordId} form={form} /> : <ChangeControlOverview form={form} />}
    </>
  );
}

export function QmsChangeControlPage({ form }: { form: QmsFormTemplate }) {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Loading change control form…</p>}>
      <ChangeControlContent form={form} />
    </Suspense>
  );
}
