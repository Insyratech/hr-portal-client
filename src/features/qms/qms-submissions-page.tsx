'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { DataTable } from '@/components/dashboard/data-table';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { DelayedLoadingOverlay } from '@/components/ui/delayed-loading-overlay';
import { apiErrorMessage } from '@/lib/api-error';
import { useToast } from '@/hooks/use-toast';
import { openQmsDocumentView } from '@/features/qms/open-qms-document';
import {
  QmsDepartmentPrompt,
  QmsDepartmentSelect,
  qmsDepartmentColumns,
  type QmsDepartmentSelection,
} from '@/features/qms/qms-department-select';
import { QmsAccessGuard } from '@/features/qms/qms-access-guard';
import {
  formatQmsSubmissionStatus,
  QMS_SUBMISSION_STATUS_OPTIONS,
} from '@/features/qms/qms-status';
import { useQmsAccess } from '@/features/qms/use-qms-access';
import { formatIstDateTime } from '@/lib/ist-format';
import { useGetQmsSubmissionsQuery, useLazyGetQmsSubmissionDownloadUrlQuery } from '@/store/api/api';
import type { QmsSubmission, QmsSubmissionStatus } from '@/types/api';

const SELECT_CLASS = 'h-10 w-full rounded border border-border bg-background px-3 text-sm';

function QmsSubmissionsBody() {
  const { highAuthority, departments } = useQmsAccess();
  const [selection, setSelection] = useState<QmsDepartmentSelection>({ parentCode: '', departmentId: '' });
  const departmentId = selection.departmentId;
  const selectedDepartment = departments.find((department) => department.id === departmentId);
  const [status, setStatus] = useState<'' | QmsSubmissionStatus>('');

  const filters = useMemo(
    () => ({
      departmentId: departmentId || undefined,
      status: status || undefined,
    }),
    [departmentId, status],
  );

  const { currentData: data, isLoading, isError, isFetching } = useGetQmsSubmissionsQuery(filters, {
    skip: !departmentId,
  });
  const [fetchDownload] = useLazyGetQmsSubmissionDownloadUrlQuery();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const rows = data?.data ?? [];

  async function onViewFile(row: QmsSubmission) {
    if (!row.hasUploadedFile) return;
    setBusy(true);
    try {
      const result = await fetchDownload(row.id).unwrap();
      openQmsDocumentView({
        downloadUrl: result.data.downloadUrl,
        fileName: result.data.fileName ?? row.originalFileName,
        contentType: result.data.contentType ?? row.contentType,
      });
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to open file.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <DelayedLoadingOverlay active={busy} />
      <PageHeader
        kicker="QMS"
        title="Submissions"
        actions={
          <Button asChild type="button">
            <Link href="/qms/submissions/new">New submission</Link>
          </Button>
        }
      />
      <p className="mb-6 max-w-2xl text-sm text-muted">
        {highAuthority
          ? 'Review queue across departments. Approve or reject from each submission.'
          : 'Your department submissions. Upload and submit for high-authority review.'}
      </p>

      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <QmsDepartmentSelect
          id="sub-dept"
          departments={departments}
          value={selection}
          onChange={setSelection}
        />
        <div>
          <Label htmlFor="sub-status">Status</Label>
          <select
            id="sub-status"
            className={SELECT_CLASS}
            value={status}
            onChange={(event) => setStatus(event.target.value as '' | QmsSubmissionStatus)}
          >
            {QMS_SUBMISSION_STATUS_OPTIONS.map((option) => (
              <option key={option.value || 'all'} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {isError ? <p className="mb-4 text-sm">Unable to load submissions.</p> : null}

      {!departmentId ? (
        <QmsDepartmentPrompt selection={selection} />
      ) : (
        <DataTable
          columns={[
            {
              id: 'code',
              header: 'Document',
              cell: (row) => (
                <Link href={`/qms/submissions/${row.id}`} className="font-medium hover:underline">
                  {row.documentCode || row.proposedDocumentCode || '—'}
                </Link>
              ),
            },
            {
              id: 'name',
              header: 'Name',
              cell: (row) => row.documentName || row.proposedDocumentName || '—',
            },
            { id: 'kind', header: 'Kind', cell: (row) => row.submissionKind },
            ...qmsDepartmentColumns<QmsSubmission>(departments, (row) => row.departmentName, selectedDepartment),
            {
              id: 'status',
              header: 'Status',
              cell: (row) => formatQmsSubmissionStatus(row.status),
            },
            { id: 'by', header: 'Submitted by', cell: (row) => row.submittedByName },
            {
              id: 'submitted',
              header: 'Submitted at',
              cell: (row) => (
                <span className="whitespace-nowrap">
                  {formatIstDateTime(row.submittedAt ?? row.createdAt)}
                </span>
              ),
            },
            {
              id: 'view',
              header: 'File',
              cell: (row) =>
                row.hasUploadedFile ? (
                  <button
                    type="button"
                    className="underline"
                    disabled={busy}
                    onClick={() => void onViewFile(row)}
                  >
                    View document
                  </button>
                ) : (
                  '—'
                ),
            },
          ]}
          rows={rows}
          loading={isLoading || isFetching}
          emptyTitle="No submissions"
          emptyDescription="Create a new document submission or open a document to propose a revision."
        />
      )}
    </>
  );
}

export function QmsSubmissionsPage() {
  return (
    <QmsAccessGuard>
      <QmsSubmissionsBody />
    </QmsAccessGuard>
  );
}
