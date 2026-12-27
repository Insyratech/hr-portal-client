'use client';

import Link from 'next/link';
import { useState } from 'react';
import { DataTable } from '@/components/dashboard/data-table';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { apiErrorMessage } from '@/lib/api-error';
import { useToast } from '@/hooks/use-toast';
import { QmsAccessGuard } from '@/features/qms/qms-access-guard';
import { downloadQmsFormRegister } from '@/features/qms/download-qms-form';
import { useGetQmsFormRegisterQuery, useGetQmsFormsQuery } from '@/store/api/api';

function QmsFormsBody() {
  const toast = useToast();
  const forms = useGetQmsFormsQuery();
  const register = useGetQmsFormRegisterQuery();
  const [exporting, setExporting] = useState(false);

  async function onExport() {
    setExporting(true);
    try {
      await downloadQmsFormRegister();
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
        Download a controlled form for your department. The document ID and file number are assigned
        on download, and the master register records who downloaded it.
      </p>

      {forms.isError ? <p className="mb-4 text-sm">Unable to load forms.</p> : null}
      <div className="mb-8 grid gap-3 md:grid-cols-2">
        {(forms.data?.data ?? []).map((form) => (
          <Link
            key={form.code}
            href={`/qms/forms/${form.code}`}
            className="rounded border border-border bg-background p-4 shadow-card hover:border-foreground"
          >
            <p className="text-sm font-medium">{form.name}</p>
            <p className="mt-1 text-xs text-muted">{form.departmentName}</p>
            <p className="mt-3 text-xs">Next document ID: {form.nextDocumentId}</p>
            <p className="text-xs text-muted">File number: {form.fileNumber}</p>
          </Link>
        ))}
      </div>
      {!forms.isLoading && (forms.data?.data.length ?? 0) === 0 ? (
        <p className="mb-8 text-sm text-muted">No downloadable forms are available for your departments yet.</p>
      ) : null}

      <h2 className="mb-3 text-sm font-medium">Master register</h2>
      {register.isError ? <p className="mb-4 text-sm">Unable to load the master register.</p> : null}
      <DataTable
        columns={[
          { id: 'file', header: 'File number', cell: (row) => row.fileNumber },
          { id: 'document', header: 'Document ID', cell: (row) => row.documentId },
          { id: 'title', header: 'Document title', cell: (row) => row.documentTitle },
          { id: 'department', header: 'Department', cell: (row) => row.departmentLabel },
          { id: 'type', header: 'Type', cell: (row) => row.documentType },
          { id: 'version', header: 'Version', cell: (row) => row.version },
          { id: 'status', header: 'Control status', cell: (row) => row.controlStatus },
          { id: 'responsible', header: 'Responsible', cell: (row) => row.responsibleName },
          { id: 'by', header: 'Downloaded by', cell: (row) => row.downloadedByName },
          {
            id: 'at',
            header: 'Downloaded at',
            cell: (row) => new Date(row.downloadedAt).toLocaleString(),
          },
        ]}
        rows={register.data?.data ?? []}
        loading={register.isLoading || register.isFetching}
        emptyTitle="No forms downloaded yet"
        emptyDescription="Each download is recorded here with its document ID and file number."
      />
    </>
  );
}

export function QmsFormsPage() {
  return (
    <QmsAccessGuard>
      <QmsFormsBody />
    </QmsAccessGuard>
  );
}
