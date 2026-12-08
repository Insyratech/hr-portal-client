'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { DataTable } from '@/components/dashboard/data-table';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { QmsAccessGuard } from '@/features/qms/qms-access-guard';
import { formatQmsSubmissionStatus } from '@/features/qms/qms-status';
import { useQmsAccess } from '@/features/qms/use-qms-access';
import {
  useGetQmsDocumentsQuery,
  useGetQmsPortalDocumentTypesQuery,
  useGetQmsSubmissionsQuery,
} from '@/store/api/api';
import type { QmsDocumentLifecycleStatus } from '@/types/api';

const SELECT_CLASS = 'h-10 w-full rounded border border-border bg-background px-3 text-sm';

const STATUS_OPTIONS: readonly { value: '' | QmsDocumentLifecycleStatus; label: string }[] = [
  { value: '', label: 'All statuses' },
  { value: 'REGISTERED', label: 'Registered' },
  { value: 'EFFECTIVE', label: 'Effective' },
  { value: 'OBSOLETE', label: 'Obsolete' },
  { value: 'ARCHIVED', label: 'Archived' },
];

function QmsDocumentsBody() {
  const { highAuthority, departments } = useQmsAccess();
  const { data: typesData } = useGetQmsPortalDocumentTypesQuery();

  const [departmentId, setDepartmentId] = useState('');
  const [documentTypeId, setDocumentTypeId] = useState('');
  const [status, setStatus] = useState<'' | QmsDocumentLifecycleStatus>('');
  const [q, setQ] = useState('');
  const [appliedQ, setAppliedQ] = useState('');

  const filters = useMemo(
    () => ({
      departmentId: departmentId || undefined,
      documentTypeId: documentTypeId || undefined,
      status: status || undefined,
      q: appliedQ || undefined,
    }),
    [departmentId, documentTypeId, status, appliedQ],
  );

  const { data, isLoading, isError, isFetching } = useGetQmsDocumentsQuery(filters);
  const { data: openSubsData } = useGetQmsSubmissionsQuery({
    departmentId: departmentId || undefined,
  });
  const rows = data?.data ?? [];
  const types = typesData?.data ?? [];
  const openSubmissions = (openSubsData?.data ?? []).filter((row) =>
    ['UPLOADED', 'SUBMITTED', 'UNDER_REVIEW'].includes(row.status),
  );

  return (
    <>
      <PageHeader
        kicker="QMS"
        title="Documents"
        actions={
          <Button asChild type="button" size="sm">
            <Link href="/qms/submissions/new">New submission</Link>
          </Button>
        }
      />
      <p className="mb-6 max-w-2xl text-sm text-muted">
        {highAuthority
          ? 'High-authority view across all QMS departments. Open a document to download versions or archive.'
          : 'Approved controlled documents appear here. Uploads stay under Submissions until high-authority approves them.'}
      </p>

      {openSubmissions.length > 0 ? (
        <section className="mb-8 max-w-3xl space-y-3 rounded border border-border p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-medium">Open submissions</h2>
            <Button asChild type="button" variant="outline" size="sm">
              <Link href="/qms/submissions">All submissions</Link>
            </Button>
          </div>
          <ul className="space-y-2 text-sm">
            {openSubmissions.slice(0, 8).map((row) => (
              <li key={row.id} className="flex flex-wrap items-center justify-between gap-2">
                <Link href={`/qms/submissions/${row.id}`} className="font-medium underline">
                  {row.documentCode || row.proposedDocumentCode || 'Submission'}
                </Link>
                <span className="text-muted">{formatQmsSubmissionStatus(row.status)}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Label htmlFor="qms-department">Department</Label>
          <select
            id="qms-department"
            className={SELECT_CLASS}
            value={departmentId}
            onChange={(event) => setDepartmentId(event.target.value)}
          >
            <option value="">
              {highAuthority ? 'All departments' : 'All assigned departments'}
            </option>
            {departments.map((department) => (
              <option key={department.id} value={department.id}>
                {department.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <Label htmlFor="qms-type">Document type</Label>
          <select
            id="qms-type"
            className={SELECT_CLASS}
            value={documentTypeId}
            onChange={(event) => setDocumentTypeId(event.target.value)}
          >
            <option value="">All types</option>
            {types.map((type) => (
              <option key={type.id} value={type.id}>
                {type.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <Label htmlFor="qms-status">Status</Label>
          <select
            id="qms-status"
            className={SELECT_CLASS}
            value={status}
            onChange={(event) =>
              setStatus(event.target.value as '' | QmsDocumentLifecycleStatus)
            }
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value || 'all'} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <Label htmlFor="qms-search">Search</Label>
          <form
            className="flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              setAppliedQ(q.trim());
            }}
          >
            <Input
              id="qms-search"
              value={q}
              onChange={(event) => setQ(event.target.value)}
              placeholder="Code or name"
            />
          </form>
        </div>
      </div>

      {!highAuthority && departments.length > 0 ? (
        <p className="mb-4 text-xs text-muted">
          Assigned: {departments.map((department) => department.name).join(' · ')}
        </p>
      ) : null}

      {isError ? <p className="mb-4 text-sm">Unable to load documents.</p> : null}

      <DataTable
        columns={[
          {
            id: 'code',
            header: 'Code',
            cell: (row) => (
              <Link href={`/qms/${row.id}`} className="font-medium hover:underline">
                {row.documentCode}
              </Link>
            ),
          },
          { id: 'name', header: 'Name', cell: (row) => row.documentName },
          { id: 'department', header: 'Department', cell: (row) => row.departmentName },
          { id: 'type', header: 'Type', cell: (row) => row.documentTypeName },
          { id: 'status', header: 'Status', cell: (row) => row.lifecycleStatus },
        ]}
        rows={rows}
        loading={isLoading || isFetching}
        emptyTitle="No approved documents yet"
        emptyDescription="Upload under Submissions. After high-authority approve + publish, the document appears here."
      />
    </>
  );
}

export function QmsDocumentsPage() {
  return (
    <QmsAccessGuard>
      <QmsDocumentsBody />
    </QmsAccessGuard>
  );
}
