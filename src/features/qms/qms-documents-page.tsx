'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { DataTable } from '@/components/dashboard/data-table';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  QmsDepartmentPrompt,
  QmsDepartmentSelect,
  qmsDepartmentColumns,
  qmsDepartmentLabel,
  type QmsDepartmentSelection,
} from '@/features/qms/qms-department-select';
import { QmsAccessGuard } from '@/features/qms/qms-access-guard';
import { QmsViewButton } from '@/features/qms/qms-view-button';
import { useQmsAccess } from '@/features/qms/use-qms-access';
import { viewQmsStoredFile } from '@/features/qms/view-qms-document';
import {
  useGetQmsDocumentsQuery,
  useGetQmsPortalDocumentTypesQuery,
  useLazyGetQmsVersionDownloadUrlQuery,
} from '@/store/api/api';
import type { QmsDocumentLifecycleStatus, QmsDocumentListItem } from '@/types/api';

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

  const [selection, setSelection] = useState<QmsDepartmentSelection>({ parentCode: '', departmentId: '' });
  const departmentId = selection.departmentId;
  const selectedDepartment = departments.find((department) => department.id === departmentId);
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

  const { currentData: data, isLoading, isError, isFetching } = useGetQmsDocumentsQuery(filters, {
    skip: !departmentId,
  });
  const [fetchVersion] = useLazyGetQmsVersionDownloadUrlQuery();
  const rows = data?.data ?? [];
  const types = typesData?.data ?? [];

  return (
    <>
      <PageHeader
        kicker="QMS"
        title="Documents"
        actions={
          <div className="flex flex-wrap gap-2">
            <Button asChild type="button" size="sm" variant="outline">
              <Link href="/qms/forms">Forms</Link>
            </Button>
            <Button asChild type="button" size="sm">
              <Link href="/qms/submissions/new">New submission</Link>
            </Button>
          </div>
        }
      />
      <p className="mb-6 max-w-2xl text-sm text-muted">
        {highAuthority
          ? 'High-authority view across all QMS departments. Open a document to view versions or archive.'
          : 'Approved controlled documents appear here. Uploads stay under Submissions until high-authority approves them.'}
      </p>

      <div className="mb-4 grid max-w-3xl gap-3 sm:grid-cols-2">
        <QmsDepartmentSelect
          id="qms-department"
          departments={departments}
          value={selection}
          onChange={setSelection}
        />
      </div>
      <div className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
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
          Assigned: {departments.map(qmsDepartmentLabel).join(' · ')}
        </p>
      ) : null}

      {isError ? <p className="mb-4 text-sm">Unable to load documents.</p> : null}

      {!departmentId ? (
        <QmsDepartmentPrompt selection={selection} />
      ) : (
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
            {
              id: 'file',
              header: 'File ID',
              cell: (row) => <span className="whitespace-nowrap">{row.fileNumber || '—'}</span>,
            },
            ...qmsDepartmentColumns<QmsDocumentListItem>(departments, (row) => row.departmentName, selectedDepartment),
            { id: 'type', header: 'Type', cell: (row) => row.documentTypeName },
            { id: 'status', header: 'Status', cell: (row) => row.lifecycleStatus },
            {
              id: 'view',
              header: 'View',
              cell: (row) => (
                <QmsViewButton
                  name={row.documentName}
                  disabled={!row.currentVersionId}
                  onView={async (preview) => {
                    if (!row.currentVersionId) {
                      preview.close();
                      throw new Error('No uploaded document is available yet.');
                    }
                    const result = await fetchVersion(row.currentVersionId).unwrap();
                    await viewQmsStoredFile(result.data, preview);
                  }}
                />
              ),
            },
          ]}
          rows={rows}
          loading={isLoading || isFetching}
          emptyTitle="No approved documents yet"
          emptyDescription="Upload under Submissions. After high-authority approval, the document appears here."
        />
      )}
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
