'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import type { FormEvent } from 'react';
import { useEffect, useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DelayedLoadingOverlay } from '@/components/ui/delayed-loading-overlay';
import { apiErrorMessage } from '@/lib/api-error';
import { useToast } from '@/hooks/use-toast';
import {
  QmsDepartmentSelect,
  qmsDepartmentSelection,
} from '@/features/qms/qms-department-select';
import { QmsAccessGuard } from '@/features/qms/qms-access-guard';
import { putToUploadUrl } from '@/features/qms/put-to-upload-url';
import { useQmsAccess } from '@/features/qms/use-qms-access';
import {
  useCompleteQmsSubmissionUploadMutation,
  useCreateQmsSubmissionMutation,
  useCreateQmsSubmissionUploadUrlMutation,
  useGetQmsFilePreviewQuery,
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
  const [selectedParentCode, setSelectedParentCode] = useState('');
  const [selectedTypeId, setSelectedTypeId] = useState<string | null>(null);
  const [documentCode, setDocumentCode] = useState(presetCode);
  const [documentName, setDocumentName] = useState(presetName);
  const [debouncedPreview, setDebouncedPreview] = useState({ name: presetName, code: presetCode });

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedPreview({ name: documentName.trim(), code: documentCode.trim() });
    }, 250);
    return () => clearTimeout(timer);
  }, [documentName, documentCode]);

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
  const previewPending =
    debouncedPreview.name !== documentName.trim() || debouncedPreview.code !== documentCode.trim();
  const preview = useGetQmsFilePreviewQuery(
    {
      departmentId: accessibleDepartmentId,
      documentTypeId: selectedType?.id ?? '',
      documentName: debouncedPreview.name,
      documentCode: debouncedPreview.code,
    },
    {
      skip: !accessibleDepartmentId || !selectedType || !debouncedPreview.name,
      refetchOnMountOrArgChange: true,
    },
  );
  const mappedFile = !previewPending && documentName.trim() ? preview.currentData?.data : null;

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const departmentId = accessibleDepartmentId;
    const documentTypeId = String(form.get('documentTypeId') ?? '');
    const proposedDocumentCode = String(form.get('proposedDocumentCode') ?? '').trim();
    const proposedDocumentName = String(form.get('proposedDocumentName') ?? '').trim();
    const file = form.get('file');
    if (!departmentId) {
      toast.error('Select a department and, where applicable, a subdepartment.');
      return;
    }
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
        <div className="grid gap-4 sm:grid-cols-2">
          <QmsDepartmentSelect
            id="departmentId"
            departments={departments}
            value={qmsDepartmentSelection(departments, selectedDepartmentId, selectedParentCode)}
            required
            disabled={busy}
            onChange={(next) => {
              setSelectedParentCode(next.parentCode);
              setSelectedDepartmentId(next.departmentId);
            }}
          />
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
          <Input
            id="proposedDocumentName"
            name="proposedDocumentName"
            required
            list="qms-document-file-names"
            value={documentName}
            onChange={(event) => setDocumentName(event.target.value)}
          />
          <datalist id="qms-document-file-names">
            {(files.currentData?.data ?? [])
              .filter(
                (file, index, all) =>
                  all.findIndex((other) => other.fileName === file.fileName) === index,
              )
              .map((file) => (
                <option key={file.id} value={file.fileName}>
                  {file.fileNumber}
                </option>
              ))}
          </datalist>
        </div>
        {accessibleDepartmentId && selectedType ? (
          <div className="rounded border border-border bg-surface p-3 text-sm" aria-live="polite">
            <p className="text-muted">File ID</p>
            {!documentName.trim() ? (
              <p className="mt-1">Enter or select a document name to see its File ID.</p>
            ) : previewPending || preview.isFetching ? (
              <p className="mt-1">Loading File ID…</p>
            ) : preview.isError ? (
              <p className="mt-1">Unable to load the File ID. The document will be mapped automatically after approval.</p>
            ) : mappedFile ? (
              <>
                <p className="mt-1 font-medium">
                  {mappedFile.fileNumber} · {mappedFile.fileName}
                </p>
                <p className="mt-1 text-xs text-muted">
                  {mappedFile.isNew
                    ? 'A new file will be created for this document when you submit it.'
                    : 'This document will be added to this file automatically.'}
                </p>
              </>
            ) : (
              <p className="mt-1">The File ID will be assigned automatically after approval.</p>
            )}
          </div>
        ) : null}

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
