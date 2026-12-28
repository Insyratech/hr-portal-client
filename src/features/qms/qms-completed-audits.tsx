'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { DataTable, type DataTableColumn } from '@/components/dashboard/data-table';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { putToUploadUrl } from '@/features/qms/put-to-upload-url';
import { apiErrorMessage } from '@/lib/api-error';
import { reservePdfPreviewWindow, showPdfPreview } from '@/lib/open-pdf-preview';
import {
  useCompleteQmsCompletedAuditMutation,
  useCreateQmsCompletedAuditUploadMutation,
  useGetQmsCompletedAuditDownloadMutation,
  useGetQmsCompletedAuditsQuery,
  useGetQmsFormRegisterQuery,
} from '@/store/api/api';
import type { QmsCompletedAudit } from '@/types/api';

const MAX_BYTES = 25 * 1024 * 1024;
const FILE_TYPES: Record<string, string> = {
  pdf: 'application/pdf',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
};

function UploadCompletedAudit({
  departmentId,
  departmentName,
  initialDocumentId,
  onClose,
}: {
  departmentId: string;
  departmentName: string;
  initialDocumentId?: string;
  onClose: () => void;
}) {
  const toast = useToast();
  const register = useGetQmsFormRegisterQuery(undefined, { refetchOnMountOrArgChange: true });
  const issues = (register.data?.data ?? []).filter((issue) => issue.departmentId === departmentId);
  const [selection, setSelection] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [uploadedId, setUploadedId] = useState<string | null>(null);
  const [createUpload] = useCreateQmsCompletedAuditUploadMutation();
  const [completeUpload] = useCompleteQmsCompletedAuditMutation();

  const initialIssue = issues.find((issue) => issue.documentId === initialDocumentId);
  const defaultIssue =
    initialIssue ?? issues.find((issue) => issue.controlStatus === 'Issued') ?? issues[0];
  const selectedId = selection ?? defaultIssue?.id ?? '';

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError('');
    if (!file) {
      setError('Choose a photo or PDF to upload.');
      return;
    }
    const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
    const contentType = FILE_TYPES[extension];
    if (!contentType) {
      setError('Upload a PDF, PNG, or JPEG photo.');
      return;
    }
    if (file.size <= 0 || file.size > MAX_BYTES) {
      setError('Choose a file larger than 0 bytes and no larger than 25 MB.');
      return;
    }
    if (!selectedId && !title.trim()) {
      setError('Enter an audit title.');
      return;
    }

    setBusy(true);
    try {
      let id = uploadedId;
      if (!id) {
        const session = await createUpload({
          departmentId,
          ...(selectedId ? { formIssueId: selectedId } : { title: title.trim() }),
          fileName: file.name,
          contentType,
          sizeBytes: file.size,
        }).unwrap();
        await putToUploadUrl({
          uploadUrl: session.data.uploadUrl,
          file,
          requiredHeaders: session.data.requiredHeaders,
        });
        id = session.data.id;
        setUploadedId(id);
      }
      const result = await completeUpload(id).unwrap();
      toast.success(
        result.data.submissionId
          ? 'Completed audit uploaded and submitted for review.'
          : 'Completed audit uploaded.',
      );
      onClose();
    } catch (cause) {
      setError(apiErrorMessage(cause, 'Unable to upload the completed audit.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto" showClose={!busy}>
        <DialogTitle>Upload completed audit</DialogTitle>
        <DialogDescription>{departmentName}</DialogDescription>
        <form className="mt-6 space-y-5" onSubmit={submit}>
          <fieldset className="space-y-5" disabled={busy || Boolean(uploadedId)}>
            <div>
              <Label htmlFor="completed-audit-document">Downloaded form</Label>
              <select
                id="completed-audit-document"
                className="h-10 w-full rounded border border-border bg-background px-3 text-sm"
                value={selectedId}
                disabled={register.isLoading}
                onChange={(event) => setSelection(event.target.value)}
              >
                {issues.map((issue) => (
                  <option key={issue.id} value={issue.id}>
                    {issue.documentId} — {issue.documentTitle} ({issue.controlStatus})
                  </option>
                ))}
                <option value="">Other completed audit</option>
              </select>
              {register.isError ? (
                <p className="mt-2 text-sm text-muted">
                  Unable to load downloaded forms. Close this window and try again.
                </p>
              ) : null}
            </div>
            {!selectedId ? (
              <div>
                <Label htmlFor="completed-audit-title">Audit title</Label>
                <Input
                  id="completed-audit-title"
                  value={title}
                  maxLength={255}
                  required
                  onChange={(event) => setTitle(event.target.value)}
                />
              </div>
            ) : null}
            <div>
              <Label htmlFor="completed-audit-file">Photo or PDF</Label>
              <Input
                id="completed-audit-file"
                type="file"
                accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
                required
                onChange={(event) => {
                  setFile(event.target.files?.[0] ?? null);
                  setError('');
                }}
              />
              <p className="mt-2 text-xs text-muted">PDF, PNG, or JPEG, up to 25 MB.</p>
            </div>
          </fieldset>
          {selectedId ? (
            <p className="text-sm leading-6 text-muted">
              The completed copy is linked to the selected Document ID. The first copy is sent for
              review in Submissions; additional copies are kept in this department&apos;s audit
              records.
            </p>
          ) : null}
          {error ? (
            <p role="alert" className="text-sm text-red-500">
              {error}
            </p>
          ) : null}
          <div className="flex flex-wrap justify-end gap-3 border-t border-border pt-5">
            <Button type="button" variant="outline" disabled={busy} onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={busy || !file || register.isLoading || register.isError}
            >
              {busy ? 'Uploading…' : uploadedId ? 'Retry saving' : 'Upload'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function QmsCompletedAudits({
  departmentId,
  departmentName,
  initialDocumentId,
  onInitialUploadClose,
}: {
  departmentId: string;
  departmentName: string;
  initialDocumentId?: string;
  onInitialUploadClose?: () => void;
}) {
  const toast = useToast();
  const [uploadOpen, setUploadOpen] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const latest = useGetQmsCompletedAuditsQuery(
    { departmentId },
    { refetchOnMountOrArgChange: true },
  );
  const all = useGetQmsCompletedAuditsQuery(
    { departmentId, all: true },
    { skip: !showAll, refetchOnMountOrArgChange: true },
  );
  const [getDownload] = useGetQmsCompletedAuditDownloadMutation();
  const total = latest.currentData?.data.total ?? 0;

  async function view(audit: QmsCompletedAudit) {
    const preview = reservePdfPreviewWindow();
    try {
      const result = await getDownload(audit.id).unwrap();
      if (preview) {
        showPdfPreview(preview, result.data.downloadUrl);
      } else {
        window.location.assign(result.data.downloadUrl);
      }
    } catch (cause) {
      preview?.close();
      toast.error(apiErrorMessage(cause, 'Unable to open the completed audit.'));
    }
  }

  function closeUpload() {
    setUploadOpen(false);
    if (initialDocumentId) onInitialUploadClose?.();
    void latest.refetch();
  }

  const columns: DataTableColumn<QmsCompletedAudit>[] = [
    {
      id: 'file',
      header: 'File ID',
      cell: (row) => <span className="whitespace-nowrap">{row.fileNumber ?? '—'}</span>,
    },
    {
      id: 'document',
      header: 'Document ID',
      cell: (row) => <span className="whitespace-nowrap">{row.documentId ?? '—'}</span>,
    },
    {
      id: 'audit',
      header: 'Completed audit',
      cell: (row) => (
        <div className="min-w-40 space-y-1">
          <p className="font-medium">{row.title}</p>
          <p className="break-all text-xs text-muted">{row.originalFileName}</p>
        </div>
      ),
    },
    { id: 'department', header: 'Department', cell: (row) => row.departmentName },
    {
      id: 'status',
      header: 'Status',
      cell: (row) =>
        row.submissionId ? (
          <Link
            href={`/qms/submissions/${row.submissionId}`}
            className="whitespace-nowrap hover:underline"
          >
            {row.status}
          </Link>
        ) : (
          <span className="whitespace-nowrap">{row.status}</span>
        ),
    },
    {
      id: 'upload',
      header: 'Uploaded by',
      cell: (row) => (
        <div className="space-y-1">
          <p>{row.uploadedByName}</p>
          <p className="whitespace-nowrap text-xs text-muted">
            {new Date(row.uploadedAt).toLocaleString()}
          </p>
        </div>
      ),
    },
    {
      id: 'view',
      header: 'File',
      cell: (row) => (
        <Button type="button" size="sm" variant="outline" onClick={() => void view(row)}>
          View
        </Button>
      ),
    },
  ];

  return (
    <section className="mb-8">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-medium">{departmentName} completed audits</h2>
        <Button
          type="button"
          size="sm"
          onClick={() => setUploadOpen(true)}
          disabled={latest.isError}
        >
          Upload completed audit
        </Button>
      </div>

      {latest.isError ? (
        <p role="alert" className="text-sm">
          {apiErrorMessage(latest.error, 'Unable to load completed audits.')}
        </p>
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={(latest.currentData?.data.items ?? []).slice(0, 5)}
            loading={latest.isLoading || (!latest.currentData && latest.isFetching)}
            emptyTitle="No completed audits uploaded yet"
            emptyDescription="Uploaded photos and PDFs of completed audits for this department will appear here."
          />
          {total > 5 ? (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 px-1">
              <p className="text-sm text-muted">Showing the latest 5 of {total} completed audits</p>
              <Button type="button" size="sm" variant="outline" onClick={() => setShowAll(true)}>
                Show more
              </Button>
            </div>
          ) : null}
        </>
      )}

      {uploadOpen || initialDocumentId ? (
        <UploadCompletedAudit
          departmentId={departmentId}
          departmentName={departmentName}
          initialDocumentId={initialDocumentId}
          onClose={closeUpload}
        />
      ) : null}

      <Dialog open={showAll} onOpenChange={setShowAll}>
        <DialogContent className="max-h-[90vh] max-w-7xl overflow-y-auto">
          <DialogTitle>{departmentName} completed audits</DialogTitle>
          <DialogDescription>All {total} completed audits, newest first.</DialogDescription>
          <div className="mt-5 min-w-0">
            {all.isError ? (
              <p role="alert" className="text-sm">
                {apiErrorMessage(all.error, 'Unable to load completed audits.')}
              </p>
            ) : (
              <DataTable
                columns={columns}
                rows={all.currentData?.data.items ?? []}
                loading={all.isLoading || (!all.currentData && all.isFetching)}
                emptyTitle="No completed audits uploaded yet"
                emptyDescription="Uploaded completed audits for this department will appear here."
              />
            )}
          </div>
          <div className="mt-5 flex justify-end">
            <Button type="button" variant="outline" onClick={() => setShowAll(false)}>
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}
