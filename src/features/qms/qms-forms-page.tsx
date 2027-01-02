'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import { QMS_TABLES, QmsTableSelector, type QmsTableId } from '@/features/qms/qms-table-selector';
import { QmsPreviewTable } from '@/features/qms/qms-preview-table';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import {
  QmsDepartmentPrompt,
  QmsDepartmentSelect,
  qmsDepartmentColumns,
  qmsDepartmentSelection,
} from '@/features/qms/qms-department-select';
import { apiErrorMessage } from '@/lib/api-error';
import { useToast } from '@/hooks/use-toast';
import { QmsAccessGuard } from '@/features/qms/qms-access-guard';
import { downloadQmsFormRegister } from '@/features/qms/download-qms-form';
import { QmsUploadedDocuments } from '@/features/qms/qms-uploaded-documents';
import { QmsFileRegister } from '@/features/qms/qms-file-register';
import { QmsViewButton } from '@/features/qms/qms-view-button';
import { useQmsAccess } from '@/features/qms/use-qms-access';
import {
  viewQmsFormTemplate,
  viewQmsIssuedDocument,
  viewQmsPolicyTemplate,
  viewQmsStoredFile,
} from '@/features/qms/view-qms-document';
import {
  useGetQmsControlledDocumentsQuery,
  useGetQmsFormRegisterQuery,
  useGetQmsFormsQuery,
  useLazyGetQmsVersionDownloadUrlQuery,
} from '@/store/api/api';
import type { QmsControlledDocument, QmsFormIssue, QmsFormTemplate } from '@/types/api';
import { formatIstDateTime } from '@/lib/ist-format';

type FormRow = QmsFormTemplate & { id: string };

function QmsFormsBody() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const toast = useToast();
  const { departments, formDepartments, highAuthority, isLoading: accessLoading } = useQmsAccess();
  const forms = useGetQmsFormsQuery();
  const register = useGetQmsFormRegisterQuery();
  const requestedDepartmentId = searchParams.get('departmentId') ?? '';
  const departmentId = formDepartments.some((department) => department.id === requestedDepartmentId)
    ? requestedDepartmentId
    : '';
  const canAccessDepartmentDocuments =
    highAuthority || departments.some((department) => department.id === departmentId);
  const documents = useGetQmsControlledDocumentsQuery(departmentId, {
    skip: !departmentId || !canAccessDepartmentDocuments,
  });
  const [fetchVersion] = useLazyGetQmsVersionDownloadUrlQuery();
  const [exporting, setExporting] = useState(false);
  const uploadDocumentId = searchParams.get('uploadDocument') || undefined;
  const [selectedTables, setSelectedTables] = useState<QmsTableId[]>([
    'forms',
    'documents',
    'uploaded',
    'master',
  ]);
  const [previousUploadDocumentId, setPreviousUploadDocumentId] = useState(uploadDocumentId);
  if (uploadDocumentId !== previousUploadDocumentId) {
    setPreviousUploadDocumentId(uploadDocumentId);
    if (uploadDocumentId) {
      setSelectedTables((current) =>
        current.includes('uploaded') ? current : [...current, 'uploaded'],
      );
    }
  }

  const availableTables = canAccessDepartmentDocuments
    ? QMS_TABLES
    : QMS_TABLES.filter((table) => table.id === 'forms' || table.id === 'master');
  const visibleTables = selectedTables.filter((id) =>
    availableTables.some((table) => table.id === id),
  );
  const firstVisibleTable = availableTables.find((table) => visibleTables.includes(table.id))?.id;
  const separatorClass = (table: QmsTableId) =>
    firstVisibleTable !== table ? 'border-t border-border pt-8' : undefined;
  const selectedDepartment =
    formDepartments.find((department) => department.id === departmentId) ?? null;
  const selection = qmsDepartmentSelection(
    formDepartments,
    departmentId,
    searchParams.get('parent') ?? '',
  );

  const departmentForms = useMemo<FormRow[]>(
    () =>
      (forms.data?.data ?? [])
        .filter((form) => form.departmentId === departmentId)
        .map((form) => ({ ...form, id: form.code })),
    [forms.data?.data, departmentId],
  );

  const departmentIssues = useMemo(
    () =>
      (register.data?.data ?? [])
        .filter((issue) => issue.departmentId === departmentId)
        .sort((left, right) => Date.parse(right.downloadedAt) - Date.parse(left.downloadedAt)),
    [register.data?.data, departmentId],
  );

  function selectDepartment(nextDepartmentId: string) {
    const next = nextDepartmentId
      ? `/qms/forms?departmentId=${encodeURIComponent(nextDepartmentId)}`
      : '/qms/forms';
    router.replace(next);
  }

  async function onExport() {
    setExporting(true);
    try {
      await downloadQmsFormRegister({
        parentCode: selection.parentCode || undefined,
        departmentId: selection.departmentId || undefined,
      });
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to export the master register.'));
    } finally {
      setExporting(false);
    }
  }

  return (
    <>
      <PageHeader
        kicker="QMS"
        title="Forms"
        actions={
          <Button type="button" size="sm" variant="outline" onClick={onExport} disabled={exporting}>
            {exporting ? 'Exporting…' : 'Export register'}
          </Button>
        }
      />
      <p className="mb-6 max-w-2xl text-sm text-muted">
        Choose a unit, then open the form, upload the signed copy, and review that unit’s form
        register. Form document IDs are assigned when the form is issued. Policy document IDs stay
        the same until the version changes.
      </p>

      <div className="mb-6 grid max-w-5xl gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <QmsDepartmentSelect
          id="qms-form-department"
          departments={formDepartments}
          value={selection}
          disabled={accessLoading}
          onChange={(next) => {
            if (next.departmentId || !next.parentCode) {
              selectDepartment(next.departmentId);
            } else {
              router.replace(`/qms/forms?parent=${encodeURIComponent(next.parentCode)}`);
            }
          }}
        />
        {departmentId ? (
          <QmsTableSelector
            tables={availableTables}
            selected={visibleTables}
            onChange={setSelectedTables}
          />
        ) : null}
      </div>

      {!departmentId ? (
        <QmsDepartmentPrompt selection={selection} />
      ) : (
        <>
          {visibleTables.length === 0 ? (
            <p className="mb-8 text-sm text-muted">
              Select one or more tables from Show tables to view this department&apos;s records.
            </p>
          ) : null}
          <div hidden={!visibleTables.includes('forms')}>
            <h2 className="mb-3 text-sm font-medium">
              {selectedDepartment?.name ?? 'Department'} forms
            </h2>
            {forms.isError ? <p className="mb-4 text-sm">Unable to load forms.</p> : null}
            <div className="mb-8">
              <QmsPreviewTable
                key={`forms-${departmentId}`}
                title={`${selectedDepartment?.name ?? 'Department'} forms`}
                columns={[
                  {
                    id: 'name',
                    header: 'Form',
                    cell: (row) => (
                      <Link href={`/qms/forms/${row.code}`} className="font-medium hover:underline">
                        {row.name}
                      </Link>
                    ),
                  },
                  { id: 'type', header: 'Type', cell: (row) => row.documentType },
                  { id: 'version', header: 'Version', cell: (row) => row.version },
                  { id: 'file', header: 'File ID', cell: (row) => row.fileNumber },
                  { id: 'next', header: 'Next document ID', cell: (row) => row.nextDocumentId },
                  {
                    id: 'view',
                    header: 'View',
                    cell: (row) => (
                      <QmsViewButton
                        name={row.name}
                        onView={(preview) => viewQmsFormTemplate(row.code, preview)}
                      />
                    ),
                  },
                ]}
                rows={departmentForms}
                loading={forms.isLoading || forms.isFetching}
                emptyTitle="No forms for this department yet"
                emptyDescription="Controlled form documents for this department will appear here."
                onRowClick={(row) => router.push(`/qms/forms/${row.code}`)}
              />
            </div>
          </div>

          {canAccessDepartmentDocuments ? (
          <div
            hidden={!visibleTables.includes('documents')}
            className={separatorClass('documents')}
          >
            <h2 className="mb-3 text-sm font-medium">
              {selectedDepartment?.name ?? 'Department'} documents
            </h2>
            {documents.isError ? <p className="mb-4 text-sm">Unable to load documents.</p> : null}
            <div className="mb-8">
              <QmsPreviewTable
                key={`documents-${departmentId}`}
                title={`${selectedDepartment?.name ?? 'Department'} documents`}
                columns={[
                  {
                    id: 'name',
                    header: 'Document',
                    cell: (row: QmsControlledDocument) =>
                      row.code ? (
                        <Link
                          href={`/qms/controlled/${row.code}`}
                          className="font-medium hover:underline"
                        >
                          {row.name}
                        </Link>
                      ) : row.registeredDocumentId ? (
                        <Link
                          href={`/qms/${row.registeredDocumentId}`}
                          className="font-medium hover:underline"
                        >
                          {row.name}
                        </Link>
                      ) : (
                        row.name
                      ),
                  },
                  { id: 'type', header: 'Type', cell: (row) => row.documentType },
                  { id: 'version', header: 'Version', cell: (row) => row.version ?? '—' },
                  { id: 'file', header: 'File ID', cell: (row) => row.fileNumber },
                  {
                    id: 'document',
                    header: 'Document ID',
                    cell: (row) => row.documentId ?? '—',
                  },
                  {
                    id: 'view',
                    header: 'View',
                    cell: (row) => (
                      <QmsViewButton
                        name={row.name}
                        disabled={!row.code && !row.registeredVersionId}
                        onView={async (preview) => {
                          if (row.code) {
                            await viewQmsPolicyTemplate(row.code, preview);
                            return;
                          }
                          if (!row.registeredVersionId) {
                            preview.close();
                            throw new Error('No template or uploaded document is available yet.');
                          }
                          const result = await fetchVersion(row.registeredVersionId).unwrap();
                          await viewQmsStoredFile(result.data, preview);
                        }}
                      />
                    ),
                  },
                ]}
                rows={documents.data?.data ?? []}
                loading={documents.isLoading || documents.isFetching}
                emptyTitle="No documents for this department yet"
                emptyDescription="Controlled documents other than forms will appear here."
                onRowClick={(row) => {
                  if (row.code) router.push(`/qms/controlled/${row.code}`);
                  else if (row.registeredDocumentId) router.push(`/qms/${row.registeredDocumentId}`);
                }}
              />
            </div>
          </div>
          ) : null}

          {canAccessDepartmentDocuments ? (
          <div hidden={!visibleTables.includes('files')} className={separatorClass('files')}>
            <QmsFileRegister
              key={departmentId}
              departmentId={departmentId}
              departmentName={selectedDepartment?.name ?? 'Department'}
              highAuthority={highAuthority}
            />
          </div>
          ) : null}

          {canAccessDepartmentDocuments ? (
          <div hidden={!visibleTables.includes('uploaded')} className={separatorClass('uploaded')}>
            <QmsUploadedDocuments
              key={`uploaded-${departmentId}`}
              departmentId={departmentId}
              departmentName={selectedDepartment?.name ?? 'Department'}
              initialDocumentId={uploadDocumentId}
              onInitialUploadClose={() => selectDepartment(departmentId)}
            />
          </div>
          ) : null}

          <div hidden={!visibleTables.includes('master')} className={separatorClass('master')}>
            <h2 className="mb-3 text-sm font-medium">Master register</h2>
            {register.isError ? <p className="mb-4 text-sm">Unable to load the master register.</p> : null}
            <QmsPreviewTable
              key={`master-${departmentId}`}
              title={`${selectedDepartment?.name ?? 'Department'} master register`}
              columns={[
                {
                  id: 'file',
                  header: 'File ID',
                  cell: (row) => <span className="whitespace-nowrap">{row.fileNumber}</span>,
                },
                {
                  id: 'document',
                  header: 'Document ID',
                  cell: (row) => <span className="whitespace-nowrap">{row.documentId}</span>,
                },
                { id: 'title', header: 'Document title', cell: (row) => row.documentTitle },
                ...qmsDepartmentColumns<QmsFormIssue>(
                  formDepartments,
                  (row) => row.departmentLabel,
                  selectedDepartment,
                ),
                { id: 'type', header: 'Type', cell: (row) => row.documentType },
                { id: 'version', header: 'Version', cell: (row) => row.version },
                { id: 'status', header: 'Control status', cell: (row) => row.controlStatus },
                { id: 'responsible', header: 'Responsible', cell: (row) => row.responsibleName },
                { id: 'by', header: 'Downloaded by', cell: (row) => row.downloadedByName },
                {
                  id: 'at',
                  header: 'Downloaded at',
                  cell: (row) => <span className="whitespace-nowrap">{formatIstDateTime(row.downloadedAt)}</span>,
                },
                {
                  id: 'view',
                  header: 'View',
                  cell: (row) => (
                    <QmsViewButton
                      name={row.documentTitle}
                      onView={(preview) => viewQmsIssuedDocument(row.id, preview)}
                    />
                  ),
                },
              ]}
              rows={departmentIssues}
              loading={register.isLoading || register.isFetching}
              emptyTitle="No forms downloaded yet"
              emptyDescription="Each download for this department is recorded here with its document ID and file number."
            />
          </div>
        </>
      )}
    </>
  );
}

export function QmsFormsPage() {
  return (
    <QmsAccessGuard forms>
      <QmsFormsBody />
    </QmsAccessGuard>
  );
}
