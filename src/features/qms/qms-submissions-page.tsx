'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { DataTable } from '@/components/dashboard/data-table';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { QmsAccessGuard } from '@/features/qms/qms-access-guard';
import {
  formatQmsSubmissionStatus,
  QMS_SUBMISSION_STATUS_OPTIONS,
} from '@/features/qms/qms-status';
import { useQmsAccess } from '@/features/qms/use-qms-access';
import { useGetQmsSubmissionsQuery } from '@/store/api/api';
import type { QmsSubmissionStatus } from '@/types/api';

const SELECT_CLASS = 'h-10 w-full rounded border border-border bg-background px-3 text-sm';

function QmsSubmissionsBody() {
  const { highAuthority, departments } = useQmsAccess();
  const [departmentId, setDepartmentId] = useState('');
  const [status, setStatus] = useState<'' | QmsSubmissionStatus>('');

  const filters = useMemo(
    () => ({
      departmentId: departmentId || undefined,
      status: status || undefined,
    }),
    [departmentId, status],
  );

  const { data, isLoading, isError } = useGetQmsSubmissionsQuery(filters);
  const rows = data?.data ?? [];

  return (
    <>
      <PageHeader
        kicker="QMS"
        title="Submissions"
        actions={
          <Button asChild type="button">
            <Link href="/qms/submissions/new">New document submission</Link>
          </Button>
        }
      />
      <p className="mb-6 max-w-2xl text-sm text-muted">
        {highAuthority
          ? 'Review queue across departments. Approve / reject / publish from each submission.'
          : 'Your department submissions. Upload and submit for high-authority review.'}
      </p>

      <div className="mb-6 grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="sub-dept">Department</Label>
          <select
            id="sub-dept"
            className={SELECT_CLASS}
            value={departmentId}
            onChange={(event) => setDepartmentId(event.target.value)}
          >
            <option value="">All in scope</option>
            {departments.map((department) => (
              <option key={department.id} value={department.id}>
                {department.name}
              </option>
            ))}
          </select>
        </div>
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
          { id: 'department', header: 'Department', cell: (row) => row.departmentName },
          {
            id: 'status',
            header: 'Status',
            cell: (row) => formatQmsSubmissionStatus(row.status),
          },
          { id: 'by', header: 'Submitted by', cell: (row) => row.submittedByName },
          {
            id: 'view',
            header: 'File',
            cell: (row) =>
              row.hasUploadedFile ? (
                <Link href={`/qms/submissions/${row.id}`} className="underline">
                  View
                </Link>
              ) : (
                '—'
              ),
          },
        ]}
        rows={rows}
        loading={isLoading}
        emptyTitle="No submissions"
        emptyDescription="Create a new document submission or open a document to propose a revision."
      />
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
