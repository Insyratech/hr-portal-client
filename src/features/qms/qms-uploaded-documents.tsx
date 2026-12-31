'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import type { DataTableColumn } from '@/components/dashboard/data-table';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { QmsPreviewTable } from '@/features/qms/qms-preview-table';
import { QmsViewButton } from '@/features/qms/qms-view-button';
import { viewQmsStoredFile } from '@/features/qms/view-qms-document';
import { qmsDepartmentColumns } from '@/features/qms/qms-department-select';
import { useQmsAccess } from '@/features/qms/use-qms-access';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { putToUploadUrl } from '@/features/qms/put-to-upload-url';
import { apiErrorMessage } from '@/lib/api-error';
import {
  useCompleteQmsCompletedAuditMutation,
  useCreateQmsCompletedAuditUploadMutation,
  useGetQmsUploadedDocumentDownloadMutation,
  useGetQmsUploadedDocumentsQuery,
  useGetQmsFormRegisterQuery,
} from '@/store/api/api';
import type { QmsFormIssue, QmsUploadedDocument } from '@/types/api';
import { formatIstDateTime } from '@/lib/ist-format';

const MAX_BYTES = 25 * 1024 * 1024;
const FILE_TYPES: Record<string, string> = {
  pdf: 'application/pdf',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
};

export function UploadCompletedAudit({
  departmentId,
  departmentName,
  initialDocumentId,
  onClose,
  lockDocument = false,
}: {
  departmentId: string;
  departmentName: string;
  initialDocumentId?: string;
  onClose: () => void;
  lockDocument?: boolean;
}) {
  const toast = useToast();
  const register = useGetQmsFormRegisterQuery(undefined, { refetchOnMountOrArgChange: true });
  const issues = uniqueIssuesByDocumentId(
    (register.data?.data ?? []).filter((issue) => issue.departmentId === departmentId),
  );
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
  const selectedId = lockDocument ? (initialIssue?.id ?? '') : (selection ?? defaultIssue?.id ?? '');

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
    if (lockDocument && !selectedId) {
      setError('Unable to load this document. Close this window and try again.');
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
      const documentLabel = lockDocument ? 'document' : 'audit';
      toast.success(
        result.data.submissionId
          ? `Completed ${documentLabel} uploaded and submitted for review.`
          : `Completed ${documentLabel} uploaded.`,
      );
      onClose();
    } catch (cause) {
      setError(
        apiErrorMessage(
          cause,
          lockDocument
            ? 'Unable to upload the completed document.'
            : 'Unable to upload the completed audit.',
        ),
      );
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
        <DialogTitle>{lockDocument ? 'Upload completed document' : 'Upload completed audit'}</DialogTitle>
        <DialogDescription>{departmentName}</DialogDescription>
        <form className="mt-6 space-y-5" onSubmit={submit}>
          <fieldset className="space-y-5" disabled={busy || Boolean(uploadedId)}>
            <div>
              <Label htmlFor="completed-audit-document">Downloaded form</Label>
              <select
                id="completed-audit-document"
                className="h-10 w-full rounded border border-border bg-background px-3 text-sm"
                value={selectedId}
                disabled={register.isLoading || lockDocument}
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
              disabled={
                busy ||
                !file ||
                register.isLoading ||
                register.isError ||
                (lockDocument && !selectedId)
              }
            >
              {busy ? 'Uploading…' : uploadedId ? 'Retry saving' : 'Upload'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function uniqueIssuesByDocumentId(issues: QmsFormIssue[]): QmsFormIssue[] {
  const latest = new Map<string, QmsFormIssue>();
  for (const issue of issues) {
    const current = latest.get(issue.documentId);
    if (!current || Date.parse(issue.downloadedAt) > Date.parse(current.downloadedAt)) {
      latest.set(issue.documentId, issue);
    }
  }
  return [...latest.values()].sort(
    (left, right) => Date.parse(right.downloadedAt) - Date.parse(left.downloadedAt),
  );
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function QmsUploadedDocuments({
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
  const { departments } = useQmsAccess();
  const [uploadOpen, setUploadOpen] = useState(false);
  const [search, setSearch] = useState('');
  const uploads = useGetQmsUploadedDocumentsQuery(departmentId, {
    refetchOnMountOrArgChange: true,
  });
  const [getDownload] = useGetQmsUploadedDocumentDownloadMutation();
  const terms = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const rows = (uploads.currentData?.data ?? []).filter((document) => {
    const text = [
      document.documentName,
      document.documentId ?? '',
      document.fileNumber ?? '',
      document.documentType ?? '',
      document.originalFileName,
      document.status,
      document.uploadedByName,
    ]
      .join(' ')
      .toLowerCase();
    return terms.every((term) => text.includes(term));
  });

  function closeUpload() {
    setUploadOpen(false);
    if (initialDocumentId) onInitialUploadClose?.();
    void uploads.refetch();
  }

  const columns: DataTableColumn<QmsUploadedDocument>[] = [
    {
      id: 'name',
      header: 'Document name',
      cell: (row) => (
        <div className="min-w-40 space-y-1">
          <p className="font-medium">{row.documentName}</p>
          <p className="break-all text-xs text-muted">
            {row.originalFileName} · {formatSize(row.sizeBytes)}
          </p>
        </div>
      ),
    },
    {
      id: 'document',
      header: 'Document ID',
      cell: (row) => {
        const href = row.registeredDocumentId
          ? `/qms/${row.registeredDocumentId}`
          : row.submissionId
            ? `/qms/submissions/${row.submissionId}`
            : null;
        return href && row.documentId ? (
          <Link href={href} className="whitespace-nowrap font-medium hover:underline">
            {row.documentId}
          </Link>
        ) : (
          <span className="whitespace-nowrap">{row.documentId ?? '—'}</span>
        );
      },
    },
    {
      id: 'file',
      header: 'File ID',
      cell: (row) => <span className="whitespace-nowrap">{row.fileNumber ?? '—'}</span>,
    },
    {
      id: 'type',
      header: 'Type / version',
      cell: (row) => (
        <div className="space-y-1">
          <p>{row.documentType ?? '—'}</p>
          {row.version ? <p className="whitespace-nowrap text-xs text-muted">{row.version}</p> : null}
        </div>
      ),
    },
    ...qmsDepartmentColumns<QmsUploadedDocument>(
      departments,
      (row) => row.departmentName,
      departments.find((item) => item.id === departmentId),
    ),
    {
      id: 'status',
      header: 'Status',
      cell: (row) => <span className="whitespace-nowrap">{row.status}</span>,
    },
    {
      id: 'upload',
      header: 'Uploaded by',
      cell: (row) => (
        <div className="space-y-1">
          <p>{row.uploadedByName}</p>
          <p className="whitespace-nowrap text-xs text-muted">
            {formatIstDateTime(row.uploadedAt)}
          </p>
        </div>
      ),
    },
    {
      id: 'view',
      header: 'View',
      cell: (row) => (
        <QmsViewButton
          name={row.documentName}
          onView={async (preview) => {
            const result = await getDownload(row.id).unwrap();
            await viewQmsStoredFile(
              {
                downloadUrl: result.data.downloadUrl,
                fileName: row.originalFileName,
                contentType: row.contentType,
              },
              preview,
            );
          }}
        />
      ),
    },
  ];

  const searchInput = (
    <div className="w-full sm:w-72">
      <Input
        type="search"
        aria-label="Search uploaded documents"
        placeholder="Search document, Document ID, or File ID…"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
    </div>
  );

  return (
    <section className="mb-8">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-medium">{departmentName} uploaded documents</h2>
        <div className="flex flex-wrap gap-3">
          <Button asChild size="sm" variant="outline">
            <Link href={`/qms/submissions/new?departmentId=${encodeURIComponent(departmentId)}`}>
              Upload document
            </Link>
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={() => setUploadOpen(true)}
            disabled={uploads.isError}
          >
            Upload completed audit
          </Button>
        </div>
      </div>
      <div className="mb-3">{searchInput}</div>

      {uploads.isError ? (
        <p role="alert" className="text-sm">
          {apiErrorMessage(uploads.error, 'Unable to load uploaded documents.')}
        </p>
      ) : (
        <QmsPreviewTable
          title={`${departmentName} uploaded documents`}
          dialogToolbar={searchInput}
          columns={columns}
          rows={rows}
          loading={uploads.isLoading || (!uploads.currentData && uploads.isFetching)}
          emptyTitle={terms.length ? 'No matching uploaded documents' : 'No documents uploaded yet'}
          emptyDescription={
            terms.length
              ? 'Try another document name, Document ID, or File ID.'
              : 'Documents and completed audits uploaded for this department will appear here.'
          }
        />
      )}

      {uploadOpen || initialDocumentId ? (
        <UploadCompletedAudit
          departmentId={departmentId}
          departmentName={departmentName}
          initialDocumentId={initialDocumentId}
          onClose={closeUpload}
        />
      ) : null}
    </section>
  );
}
