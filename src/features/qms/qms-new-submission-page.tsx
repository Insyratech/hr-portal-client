'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DelayedLoadingOverlay } from '@/components/ui/delayed-loading-overlay';
import { apiErrorMessage } from '@/lib/api-error';
import { useToast } from '@/hooks/use-toast';
import { QmsAccessGuard } from '@/features/qms/qms-access-guard';
import { putToUploadUrl } from '@/features/qms/put-to-upload-url';
import { useQmsAccess } from '@/features/qms/use-qms-access';
import {
  useCompleteQmsSubmissionUploadMutation,
  useCreateQmsSubmissionMutation,
  useCreateQmsSubmissionUploadUrlMutation,
  useGetQmsFilesQuery,
  useGetQmsPortalDocumentTypesQuery,
  useSubmitQmsSubmissionMutation,
} from '@/store/api/api';

const SELECT_CLASS = 'h-10 w-full rounded border border-border bg-background px-3 text-sm';

function QmsNewSubmissionBody() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();
  const { departments } = useQmsAccess();
  const { data: typesData } = useGetQmsPortalDocumentTypesQuery();
  const presetCode = searchParams.get('code') ?? '';
  const presetName = searchParams.get('name') ?? '';
  const presetDepartmentId = searchParams.get('departmentId') ?? '';
  const reportTypeId = (typesData?.data ?? []).find((type) => type.code === 'REPORT')?.id ?? '';
  const [createSubmission, { isLoading: creating }] = useCreateQmsSubmissionMutation();
  const [createUploadUrl] = useCreateQmsSubmissionUploadUrlMutation();
  const [completeUpload] = useCompleteQmsSubmissionUploadMutation();
  const [submitSubmission] = useSubmitQmsSubmissionMutation();
  const [busy, setBusy] = useState(false);
  const [selectedDepartmentId, setSelectedDepartmentId] = useState(presetDepartmentId);
  const [selectedTypeId, setSelectedTypeId] = useState<string | null>(null);
  const [documentCode, setDocumentCode] = useState(presetCode);

  const types = typesData?.data ?? [];
  const accessibleDepartmentId = departments.some((department) => department.id === selectedDepartmentId)
    ? selectedDepartmentId
    : '';
  const files = useGetQmsFilesQuery(accessibleDepartmentId, {
    skip: !accessibleDepartmentId,
    refetchOnMountOrArgChange: true,
  });
  const selectedType = types.find(
    (type) => type.id === (selectedTypeId ?? (presetCode ? reportTypeId : '')),
  );
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: 'numeric',
  }).formatToParts(now);
  const currentYear = Number(parts.find((part) => part.type === 'year')?.value);
  const currentMonth = Number(parts.find((part) => part.type === 'month')?.value);
  const startYear = currentMonth < 4 ? currentYear - 1 : currentYear;
  const financialYear =
    documentCode.trim().toUpperCase().match(/^30M\/(\d{2}-\d{2})\/[^/]+\/\d+(?:\/|$)/)?.[1] ??
    `${String(startYear % 100).padStart(2, '0')}-${String((startYear + 1) % 100).padStart(2, '0')}`;
  const mappedFile = (files.currentData?.data ?? []).find(
    (file) =>
      selectedType &&
      file.fileType.toUpperCase() === selectedType.code.toUpperCase() &&
      file.financialYear === financialYear &&
      /^30M\/\d{2}-\d{2}\/[^/]+\/\d{3}$/.test(file.fileNumber),
  );

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const departmentId = String(form.get('departmentId') ?? '');
    const documentTypeId = String(form.get('documentTypeId') ?? '');
    const proposedDocumentCode = String(form.get('proposedDocumentCode') ?? '').trim();
    const proposedDocumentName = String(form.get('proposedDocumentName') ?? '').trim();
    const file = form.get('file');
    if (!(file instanceof File) || file.size === 0) {
      toast.error('Choose a file to upload.');
      return;
    }

    setBusy(true);
    try {
      const created = await createSubmission({
        submissionKind: 'NEW_DOCUMENT',
        departmentId,
        documentTypeId,
        proposedDocumentCode,
        proposedDocumentName,
      }).unwrap();

      const session = await createUploadUrl({
        id: created.data.id,
        fileName: file.name,
        contentType: file.type || 'application/octet-stream',
        sizeBytes: file.size,
      }).unwrap();

      await putToUploadUrl({
        uploadUrl: session.data.uploadUrl,
        file,
        requiredHeaders: session.data.requiredHeaders,
      });

      await completeUpload({ id: created.data.id, objectId: session.data.objectId }).unwrap();
      await submitSubmission(created.data.id).unwrap();

      toast.success('Submission sent for review.');
      router.push(`/qms/submissions/${created.data.id}`);
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to create submission.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <DelayedLoadingOverlay active={busy || creating} />
      <PageHeader
        kicker="QMS"
        title="New submission"
      />
      <p className="mb-6 max-w-2xl text-sm text-muted">
        Propose a new controlled document. It stays a submission until high-authority approves it.
      </p>
      <form className="max-w-xl space-y-4" onSubmit={onSubmit}>
        <div>
          <Label htmlFor="departmentId">Department</Label>
          <select
            key={`${presetDepartmentId || 'department'}-${departments.length}`}
            id="departmentId"
            name="departmentId"
            className={SELECT_CLASS}
            required
            defaultValue={presetDepartmentId}
            onChange={(event) => setSelectedDepartmentId(event.target.value)}
          >
            <option value="" disabled>
              Select department
            </option>
            {departments.map((department) => (
              <option key={department.id} value={department.id}>
                {department.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <Label htmlFor="documentTypeId">Document type</Label>
          <select
            key={`${reportTypeId || 'type'}-${types.length}`}
            id="documentTypeId"
            name="documentTypeId"
            className={SELECT_CLASS}
            required
            defaultValue={selectedTypeId ?? (presetCode ? reportTypeId : '')}
            onChange={(event) => setSelectedTypeId(event.target.value)}
          >
            <option value="" disabled>
              Select type
            </option>
            {types.map((type) => (
              <option key={type.id} value={type.id}>
                {type.name}
              </option>
            ))}
          </select>
        </div>
        {accessibleDepartmentId && selectedType ? (
          <div className="rounded border border-border bg-surface p-3 text-sm" aria-live="polite">
            <p className="text-muted">File ID</p>
            {files.isError ? (
              <p className="mt-1">Unable to load the File ID. The document will be mapped automatically after approval.</p>
            ) : files.isLoading || (!files.currentData && files.isFetching) ? (
              <p className="mt-1">Loading File ID…</p>
            ) : mappedFile ? (
              <p className="mt-1 font-medium">
                {mappedFile.fileNumber} · {mappedFile.fileName}
              </p>
            ) : (
              <p className="mt-1">The File ID will be assigned automatically after approval.</p>
            )}
            {mappedFile ? (
              <p className="mt-1 text-xs text-muted">
                This document will be added to this file automatically after approval.
              </p>
            ) : null}
          </div>
        ) : null}

        <div>
          <Label htmlFor="proposedDocumentCode">Document code</Label>
          <Input
            id="proposedDocumentCode"
            name="proposedDocumentCode"
            required
            placeholder="QA-SOP-001"
            value={documentCode}
            onChange={(event) => setDocumentCode(event.target.value)}
          />
        </div>
        <div>
          <Label htmlFor="proposedDocumentName">Document name</Label>
          <Input id="proposedDocumentName" name="proposedDocumentName" required defaultValue={presetName} />
        </div>
        <div>
          <Label htmlFor="file">File (PDF / Word / image)</Label>
          <Input id="file" name="file" type="file" required />
        </div>
        <div className="flex gap-2">
          <Button type="submit" disabled={busy}>
            {busy ? 'Submitting…' : 'Upload & submit'}
          </Button>
          <Button asChild type="button" variant="outline">
            <Link href="/qms/submissions">Cancel</Link>
          </Button>
        </div>
      </form>
    </>
  );
}

export function QmsNewSubmissionPage() {
  return (
    <QmsAccessGuard>
      <QmsNewSubmissionBody />
    </QmsAccessGuard>
  );
}
