'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { FormEvent } from 'react';
import { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PageLoading } from '@/components/ui/page-loading';
import { DelayedLoadingOverlay } from '@/components/ui/delayed-loading-overlay';
import { apiErrorMessage } from '@/lib/api-error';
import { useToast } from '@/hooks/use-toast';
import { QmsAccessGuard } from '@/features/qms/qms-access-guard';
import { openQmsDocumentView } from '@/features/qms/open-qms-document';
import { putToUploadUrl } from '@/features/qms/put-to-upload-url';
import { useQmsAccess } from '@/features/qms/use-qms-access';
import {
  useArchiveQmsDocumentMutation,
  useCompleteQmsSubmissionUploadMutation,
  useCreateQmsSubmissionMutation,
  useCreateQmsSubmissionUploadUrlMutation,
  useGetQmsDocumentQuery,
  useGetQmsDocumentVersionsQuery,
  useLazyGetQmsVersionDownloadUrlQuery,
  useSubmitQmsSubmissionMutation,
} from '@/store/api/api';

function QmsDocumentDetailBody({ id }: { id: string }) {
  const router = useRouter();
  const toast = useToast();
  const { highAuthority, departments } = useQmsAccess();
  const { data, isLoading, isError, error, refetch } = useGetQmsDocumentQuery(id);
  const { data: versionsData, isLoading: versionsLoading } = useGetQmsDocumentVersionsQuery(id);
  const [fetchDownload] = useLazyGetQmsVersionDownloadUrlQuery();
  const [archiveDocument] = useArchiveQmsDocumentMutation();
  const [createSubmission] = useCreateQmsSubmissionMutation();
  const [createUploadUrl] = useCreateQmsSubmissionUploadUrlMutation();
  const [completeUpload] = useCompleteQmsSubmissionUploadMutation();
  const [submitSubmission] = useSubmitQmsSubmissionMutation();
  const [busy, setBusy] = useState(false);
  const [changeReason, setChangeReason] = useState('');

  const document = data?.data;
  const versions = versionsData?.data ?? [];
  const canSubmit =
    Boolean(document) && departments.some((department) => department.id === document!.departmentId);
  const canRevise =
    canSubmit &&
    document != null &&
    document.lifecycleStatus !== 'ARCHIVED' &&
    document.lifecycleStatus !== 'OBSOLETE';

  async function onViewDocument(versionId: string) {
    setBusy(true);
    try {
      const result = await fetchDownload(versionId).unwrap();
      const version = versions.find((entry) => entry.id === versionId);
      openQmsDocumentView({
        downloadUrl: result.data.downloadUrl,
        fileName: result.data.fileName ?? version?.originalFileName,
        contentType: result.data.contentType ?? version?.contentType,
      });
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to open document.'));
    } finally {
      setBusy(false);
    }
  }

  async function onArchive(mode: 'OBSOLETE' | 'ARCHIVED') {
    if (!document) return;
    setBusy(true);
    try {
      await archiveDocument({ id: document.id, mode }).unwrap();
      toast.success(mode === 'OBSOLETE' ? 'Marked obsolete.' : 'Document archived.');
      await refetch();
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to update document.'));
    } finally {
      setBusy(false);
    }
  }

  async function onRevision(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!document) return;
    const form = new FormData(event.currentTarget);
    const file = form.get('file');
    const reason = changeReason.trim();
    if (!reason) {
      toast.error('Change reason is required.');
      return;
    }
    if (!(file instanceof File) || file.size === 0) {
      toast.error('Choose a file to upload.');
      return;
    }

    setBusy(true);
    try {
      const created = await createSubmission({
        submissionKind: 'REVISION',
        departmentId: document.departmentId,
        documentId: document.id,
        changeReason: reason,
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

      toast.success('Revision submitted for review.');
      router.push(`/qms/submissions/${created.data.id}`);
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to submit revision.'));
    } finally {
      setBusy(false);
    }
  }

  if (isLoading) {
    return <PageLoading compact message="Loading document…" />;
  }

  if (isError || !document) {
    const status =
      error && typeof error === 'object' && 'status' in error
        ? Number((error as { status?: number }).status)
        : undefined;
    return (
      <div className="space-y-4">
        <PageHeader
          kicker="QMS"
          title={status === 403 ? 'Access denied' : 'Document not found'}
        />
        <p className="max-w-xl text-sm text-muted">
          {status === 403
            ? 'You cannot view documents outside your assigned QMS departments.'
            : 'This document is not available.'}
        </p>
        <Button asChild type="button" variant="outline" size="sm">
          <Link href="/qms">Back to documents</Link>
        </Button>
      </div>
    );
  }

  return (
    <>
      <DelayedLoadingOverlay active={busy} />
      <PageHeader
        kicker="QMS"
        title={document.documentCode}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild type="button" variant="outline" size="sm">
              <Link href="/qms">All documents</Link>
            </Button>
            <Button asChild type="button" variant="outline" size="sm">
              <Link href="/qms/submissions">Submissions</Link>
            </Button>
          </div>
        }
      />
      <p className="mb-6 max-w-2xl text-sm text-muted">{document.documentName}</p>

      <dl className="mb-8 grid max-w-2xl gap-4 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-muted">Department</dt>
          <dd className="mt-1 font-medium">{document.departmentName}</dd>
        </div>
        <div>
          <dt className="text-muted">Type</dt>
          <dd className="mt-1 font-medium">{document.documentTypeName}</dd>
        </div>
        <div>
          <dt className="text-muted">Status</dt>
          <dd className="mt-1 font-medium">{document.lifecycleStatus}</dd>
        </div>
        <div>
          <dt className="text-muted">Current revision</dt>
          <dd className="mt-1 font-medium">{document.currentRevisionLabel ?? '—'}</dd>
        </div>
        <div>
          <dt className="text-muted">Confidentiality</dt>
          <dd className="mt-1 font-medium">{document.confidentialityLevel}</dd>
        </div>
        <div>
          <dt className="text-muted">Owner</dt>
          <dd className="mt-1 font-medium">{document.ownerEmployeeName ?? '—'}</dd>
        </div>
        <div>
          <dt className="text-muted">Updated</dt>
          <dd className="mt-1 font-medium">{new Date(document.updatedAt).toLocaleString()}</dd>
        </div>
      </dl>

      <section className="mb-8 max-w-2xl space-y-3">
        <h2 className="text-sm font-medium">Versions</h2>
        {versionsLoading ? (
          <p className="text-sm text-muted">Loading versions…</p>
        ) : versions.length === 0 ? (
          <p className="text-sm text-muted">No approved versions yet.</p>
        ) : (
          <ul className="space-y-2">
            {versions.map((version) => (
              <li
                key={version.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded border border-border px-3 py-2 text-sm"
              >
                <div>
                  <p className="font-medium">
                    {version.revisionLabel} · {version.versionStatus}
                  </p>
                  <p className="text-muted">
                    {version.originalFileName} · approved by {version.approvedByName}
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={busy}
                  onClick={() => void onViewDocument(version.id)}
                >
                  View document
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {canRevise ? (
        <section className="mb-8 max-w-xl space-y-3 rounded border border-border p-4">
          <h2 className="text-sm font-medium">Propose revision</h2>
          <p className="text-sm text-muted">
            Upload a new file. High-authority must approve and publish before it becomes effective.
          </p>
          <form className="space-y-3" onSubmit={onRevision}>
            <div>
              <Label htmlFor="changeReason">Change reason</Label>
              <Input
                id="changeReason"
                value={changeReason}
                onChange={(event) => setChangeReason(event.target.value)}
                required
                placeholder="Why this revision is needed"
              />
            </div>
            <div>
              <Label htmlFor="revision-file">File</Label>
              <Input id="revision-file" name="file" type="file" required />
            </div>
            <Button type="submit" disabled={busy}>
              {busy ? 'Submitting…' : 'Upload & submit revision'}
            </Button>
          </form>
        </section>
      ) : null}

      {highAuthority &&
      document.lifecycleStatus !== 'ARCHIVED' &&
      document.lifecycleStatus !== 'OBSOLETE' ? (
        <section className="max-w-xl space-y-3 rounded border border-border p-4">
          <h2 className="text-sm font-medium">Lifecycle</h2>
          <p className="text-sm text-muted">
            Obsolete keeps history visible; archive removes it from active use.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => void onArchive('OBSOLETE')}
            >
              Mark obsolete
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={() => void onArchive('ARCHIVED')}
            >
              Archive
            </Button>
          </div>
        </section>
      ) : null}
    </>
  );
}

export function QmsDocumentDetailPage({ id }: { id: string }) {
  return (
    <QmsAccessGuard>
      <QmsDocumentDetailBody id={id} />
    </QmsAccessGuard>
  );
}
