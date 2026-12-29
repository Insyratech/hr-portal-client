'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ActionConfirmDialog } from '@/components/dashboard/action-confirm-dialog';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PageLoading } from '@/components/ui/page-loading';
import { DelayedLoadingOverlay } from '@/components/ui/delayed-loading-overlay';
import { apiErrorMessage } from '@/lib/api-error';
import { useToast } from '@/hooks/use-toast';
import { QmsDepartmentDetails } from '@/features/qms/qms-department-select';
import { QmsAccessGuard } from '@/features/qms/qms-access-guard';
import { openQmsDocumentView } from '@/features/qms/open-qms-document';
import { putToUploadUrl } from '@/features/qms/put-to-upload-url';
import { formatQmsSubmissionStatus } from '@/features/qms/qms-status';
import { useQmsAccess } from '@/features/qms/use-qms-access';
import { formatIstDateTime } from '@/lib/ist-format';
import {
  useApproveQmsSubmissionMutation,
  useCompleteQmsSubmissionUploadMutation,
  useCreateQmsSubmissionUploadUrlMutation,
  useGetQmsSubmissionQuery,
  useLazyGetQmsSubmissionDownloadUrlQuery,
  useRejectQmsSubmissionMutation,
  useSubmitQmsSubmissionMutation,
} from '@/store/api/api';

type ReviewDecision = 'APPROVE' | 'REJECT';

function QmsSubmissionDetailBody({ id }: { id: string }) {
  const toast = useToast();
  const { highAuthority, departments } = useQmsAccess();
  const { data, isLoading, isError, refetch } = useGetQmsSubmissionQuery(id);
  const [fetchDownload] = useLazyGetQmsSubmissionDownloadUrlQuery();
  const [createUploadUrl] = useCreateQmsSubmissionUploadUrlMutation();
  const [completeUpload] = useCompleteQmsSubmissionUploadMutation();
  const [submitSubmission] = useSubmitQmsSubmissionMutation();
  const [rejectSubmission] = useRejectQmsSubmissionMutation();
  const [approveSubmission] = useApproveQmsSubmissionMutation();
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [pendingDecision, setPendingDecision] = useState<ReviewDecision | null>(null);

  const submission = data?.data;

  async function run(action: () => Promise<unknown>, success: string) {
    setBusy(true);
    try {
      await action();
      toast.success(success);
      await refetch();
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Action failed.'));
    } finally {
      setBusy(false);
    }
  }

  function requestDecision(decision: ReviewDecision) {
    if (decision === 'REJECT' && !comment.trim()) {
      toast.error('Comment is required to reject.');
      return;
    }
    setPendingDecision(decision);
  }

  async function confirmDecision() {
    if (!submission || !pendingDecision) return;
    const decision = pendingDecision;
    setPendingDecision(null);
    if (decision === 'REJECT') {
      await run(
        () =>
          rejectSubmission({
            id: submission.id,
            comment: comment.trim(),
          }).unwrap(),
        'Rejected.',
      );
      return;
    }
    await run(
      () => approveSubmission({ id: submission.id, comment }).unwrap(),
      'Approved and published.',
    );
  }

  async function onViewFile() {
    if (!submission?.hasUploadedFile) return;
    setBusy(true);
    try {
      const result = await fetchDownload(submission.id).unwrap();
      openQmsDocumentView({
        downloadUrl: result.data.downloadUrl,
        fileName: result.data.fileName ?? submission.originalFileName,
        contentType: result.data.contentType ?? submission.contentType,
      });
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to open file.'));
    } finally {
      setBusy(false);
    }
  }

  async function onReupload(file: File) {
    if (!submission) return;
    setBusy(true);
    try {
      const session = await createUploadUrl({
        id: submission.id,
        fileName: file.name,
        contentType: file.type || 'application/octet-stream',
        sizeBytes: file.size,
      }).unwrap();
      await putToUploadUrl({
        uploadUrl: session.data.uploadUrl,
        file,
        requiredHeaders: session.data.requiredHeaders,
      });
      await completeUpload({ id: submission.id, objectId: session.data.objectId }).unwrap();
      toast.success('File uploaded.');
      await refetch();
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Upload failed.'));
    } finally {
      setBusy(false);
    }
  }

  if (isLoading) return <PageLoading compact message="Loading submission…" />;
  if (isError || !submission) {
    return (
      <div className="space-y-4">
        <PageHeader kicker="QMS" title="Submission not found" />
        <Button asChild type="button" variant="outline" size="sm">
          <Link href="/qms/submissions">Back</Link>
        </Button>
      </div>
    );
  }

  const canEditUpload = submission.status === 'UPLOADED';
  const isPublished = submission.approvals.some(
    (approval) => approval.decision === 'PUBLISH',
  );

  return (
    <>
      <DelayedLoadingOverlay active={busy} />
      <PageHeader
        kicker="QMS"
        title={submission.documentCode || submission.proposedDocumentCode || 'Submission'}
      />
      <p className="mb-6 max-w-2xl text-sm text-muted">
        {submission.documentName || submission.proposedDocumentName} ·{' '}
        {formatQmsSubmissionStatus(submission.status)}
      </p>

      <dl className="mb-8 grid max-w-2xl gap-4 text-sm sm:grid-cols-2">
        <div className="min-w-0">
          <dt className="text-muted">Kind</dt>
          <dd className="mt-1 font-medium">{submission.submissionKind}</dd>
        </div>
        <QmsDepartmentDetails
          departmentId={submission.departmentId}
          departmentName={submission.departmentName}
          departments={departments}
        />
        <div className="min-w-0">
          <dt className="text-muted">File</dt>
          <dd className="mt-1 break-all font-medium">
            {submission.hasUploadedFile
              ? submission.originalFileName || 'Uploaded'
              : 'Not uploaded'}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="text-muted">Submitted by</dt>
          <dd className="mt-1 break-words font-medium">{submission.submittedByName}</dd>
        </div>
        <div className="min-w-0">
          <dt className="text-muted">Submitted at</dt>
          <dd className="mt-1 break-words font-medium">
            {formatIstDateTime(submission.submittedAt ?? submission.createdAt)}
          </dd>
        </div>
        {submission.changeReason ? (
          <div className="min-w-0 sm:col-span-2">
            <dt className="text-muted">Change reason</dt>
            <dd className="mt-1 break-words font-medium">{submission.changeReason}</dd>
          </div>
        ) : null}
      </dl>

      {submission.hasUploadedFile ? (
        <div className="mb-6">
          <Button type="button" variant="outline" disabled={busy} onClick={() => void onViewFile()}>
            View document
          </Button>
        </div>
      ) : null}

      {canEditUpload ? (
        <div className="mb-6 max-w-xl space-y-3 rounded border border-border p-4">
          <Label htmlFor="reupload">Upload / replace file</Label>
          <Input
            id="reupload"
            type="file"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void onReupload(file);
            }}
          />
          <Button
            type="button"
            disabled={!submission.hasUploadedFile || busy}
            onClick={() =>
              void run(() => submitSubmission(submission.id).unwrap(), 'Submitted for review.')
            }
          >
            Submit for review
          </Button>
        </div>
      ) : null}

      {highAuthority ? (
        <div className="mb-8 max-w-xl space-y-3 rounded border border-border p-4">
          <p className="text-sm font-medium">High-authority review</p>
          {submission.status === 'UNDER_REVIEW' || submission.status === 'SUBMITTED' ? (
            <>
              <div>
                <Label htmlFor="comment">Comment</Label>
                <Input
                  id="comment"
                  value={comment}
                  onChange={(event) => setComment(event.target.value)}
                  placeholder="Required for reject"
                  disabled={busy}
                />
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  className="border-danger bg-[color-mix(in_srgb,var(--danger)_18%,transparent)] text-danger hover:bg-[color-mix(in_srgb,var(--danger)_28%,transparent)]"
                  onClick={() => requestDecision('REJECT')}
                >
                  Reject
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  disabled={busy}
                  className="border-success bg-[color-mix(in_srgb,var(--success)_18%,transparent)] text-success hover:bg-[color-mix(in_srgb,var(--success)_28%,transparent)]"
                  onClick={() => requestDecision('APPROVE')}
                >
                  Approve
                </Button>
              </div>
            </>
          ) : null}
          {submission.status === 'APPROVED' && !isPublished ? (
            <Button
              type="button"
              disabled={busy}
              onClick={() => requestDecision('APPROVE')}
            >
              Approve
            </Button>
          ) : null}
          {isPublished ? (
            <p className="text-sm text-muted">This revision is effective.</p>
          ) : null}
        </div>
      ) : null}

      <ActionConfirmDialog
        open={pendingDecision !== null}
        title={pendingDecision === 'REJECT' ? 'Reject this submission?' : 'Approve this submission?'}
        description={
          pendingDecision === 'REJECT'
            ? 'This will reject the submission. The comment you entered will be recorded.'
            : 'This will approve the submission and make the revision effective.'
        }
        confirmLabel={pendingDecision === 'REJECT' ? 'Reject' : 'Approve'}
        pending={busy}
        onCancel={() => {
          if (!busy) setPendingDecision(null);
        }}
        onConfirm={() => void confirmDecision()}
      />

      {submission.approvals.length > 0 ? (
        <div className="max-w-2xl space-y-3">
          <h2 className="text-sm font-medium">Review history</h2>
          <ul className="space-y-2 text-sm">
            {submission.approvals.map((approval) => (
              <li key={approval.id} className="rounded border border-border px-3 py-2">
                <span className="font-medium">{approval.decision}</span> · {approval.actorEmployeeName} ·{' '}
                {formatIstDateTime(approval.createdAt)}
                {approval.comment ? (
                  <p className="mt-1 text-muted">{approval.comment}</p>
                ) : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {submission.documentId ? (
        <p className="mt-8 text-sm">
          <Link href={`/qms/${submission.documentId}`} className="underline">
            Open document register
          </Link>
        </p>
      ) : null}
    </>
  );
}

export function QmsSubmissionDetailPage({ id }: { id: string }) {
  return (
    <QmsAccessGuard>
      <QmsSubmissionDetailBody id={id} />
    </QmsAccessGuard>
  );
}
