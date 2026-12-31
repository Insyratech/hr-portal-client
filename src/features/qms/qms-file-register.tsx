'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { DataTable } from '@/components/dashboard/data-table';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { qmsDepartmentColumns, qmsDepartmentLabel } from '@/features/qms/qms-department-select';
import { useQmsAccess } from '@/features/qms/use-qms-access';
import { QmsPreviewTable } from '@/features/qms/qms-preview-table';
import { QmsViewButton } from '@/features/qms/qms-view-button';
import {
  viewQmsIssuedDocument,
  viewQmsStoredFile,
  viewQmsTarget,
} from '@/features/qms/view-qms-document';
import { apiErrorMessage } from '@/lib/api-error';
import {
  useGetQmsFileDocumentsQuery,
  useGetQmsFilesQuery,
  useGetQmsUploadedDocumentDownloadMutation,
  useLazyGetQmsFileViewQuery,
  useLazyGetQmsVersionDownloadUrlQuery,
  useRenameQmsFileMutation,
} from '@/store/api/api';
import type { QmsFile } from '@/types/api';
import { formatIstDateTime } from '@/lib/ist-format';

function FileDetails({
  file,
  highAuthority,
  onClose,
}: {
  file: QmsFile;
  highAuthority: boolean;
  onClose: () => void;
}) {
  const toast = useToast();
  const { departments } = useQmsAccess();
  const department = departments.find((item) => item.id === file.departmentId);
  const documents = useGetQmsFileDocumentsQuery(file.id, { refetchOnMountOrArgChange: true });
  const [fetchVersion] = useLazyGetQmsVersionDownloadUrlQuery();
  const [renameFile, { isLoading: saving }] = useRenameQmsFileMutation();
  const [editing, setEditing] = useState(false);
  const [fileName, setFileName] = useState(file.fileName);

  async function saveName() {
    const name = fileName.trim();
    if (!name) return;
    try {
      await renameFile({ id: file.id, fileName: name }).unwrap();
      setEditing(false);
      toast.success('File name updated.');
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to update the file name.'));
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !saving) onClose();
      }}
    >
      <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto">
        <DialogTitle>{file.fileNumber}</DialogTitle>
        <DialogDescription>
          {file.fileName} · {file.fileType} · {department ? qmsDepartmentLabel(department) : file.departmentName}
        </DialogDescription>

        {highAuthority ? (
          <div className="mt-4">
            {editing ? (
              <form
                className="flex flex-wrap items-end gap-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  void saveName();
                }}
              >
                <div className="min-w-48 flex-1">
                  <Label htmlFor="qms-file-name">File name</Label>
                  <Input
                    id="qms-file-name"
                    value={fileName}
                    maxLength={200}
                    required
                    disabled={saving}
                    onChange={(event) => setFileName(event.target.value)}
                  />
                </div>
                <Button type="submit" size="sm" disabled={saving || !fileName.trim()}>
                  {saving ? 'Saving…' : 'Save'}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={saving}
                  onClick={() => {
                    setFileName(file.fileName);
                    setEditing(false);
                  }}
                >
                  Cancel
                </Button>
              </form>
            ) : (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setFileName(file.fileName);
                  setEditing(true);
                }}
              >
                Edit file name
              </Button>
            )}
          </div>
        ) : null}

        <div className="mt-5 min-w-0 max-w-full">
          {documents.isError ? (
            <p className="text-sm">
              {apiErrorMessage(documents.error, 'Unable to load documents in this file.')}
            </p>
          ) : (
            <DataTable
              columns={[
                {
                  id: 'document',
                  header: 'Document ID',
                  cell: (row) =>
                    row.registeredDocumentId ? (
                      <Link href={`/qms/${row.registeredDocumentId}`} className="hover:underline">
                        {row.documentId}
                      </Link>
                    ) : (
                      row.documentId
                    ),
                },
                { id: 'title', header: 'Document title', cell: (row) => row.documentTitle },
                { id: 'type', header: 'Type', cell: (row) => row.documentType },
                { id: 'status', header: 'Status', cell: (row) => row.controlStatus },
                {
                  id: 'created',
                  header: 'Created at',
                  cell: (row) => formatIstDateTime(row.createdAt),
                },
                {
                  id: 'view',
                  header: 'View',
                  cell: (row) => (
                    <QmsViewButton
                      name={row.documentTitle}
                      disabled={!row.registeredVersionId && !row.issueId}
                      onView={async (preview) => {
                        if (row.registeredVersionId) {
                          const result = await fetchVersion(row.registeredVersionId).unwrap();
                          await viewQmsStoredFile(result.data, preview);
                          return;
                        }
                        if (!row.issueId) {
                          preview.close();
                          throw new Error('No template or uploaded document is available yet.');
                        }
                        await viewQmsIssuedDocument(row.issueId, preview);
                      }}
                    />
                  ),
                },
              ]}
              rows={documents.currentData?.data ?? []}
              loading={documents.isLoading}
              emptyTitle="No documents in this file yet"
              emptyDescription="Documents issued or registered under this File ID will appear here."
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function fileActivityTime(file: QmsFile): number {
  return Math.max(
    Date.parse(file.createdAt) || 0,
    file.lastDocumentAt ? Date.parse(file.lastDocumentAt) || 0 : 0,
  );
}

export function QmsFileRegister({
  departmentId,
  departmentName,
  highAuthority,
}: {
  departmentId: string;
  departmentName: string;
  highAuthority: boolean;
}) {
  const { departments } = useQmsAccess();
  const department = departments.find((item) => item.id === departmentId);
  const files = useGetQmsFilesQuery(departmentId, { refetchOnMountOrArgChange: true });
  const [fetchFileView] = useLazyGetQmsFileViewQuery();
  const [fetchVersion] = useLazyGetQmsVersionDownloadUrlQuery();
  const [getUploadedDownload] = useGetQmsUploadedDocumentDownloadMutation();
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const allFiles = files.currentData?.data;
  const rows = useMemo(() => {
    const terms = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return [...(allFiles ?? [])]
      .sort((a, b) => fileActivityTime(b) - fileActivityTime(a))
      .filter((file) => {
        const text = [
          file.fileNumber,
          file.fileName,
          file.fileType,
          department ? qmsDepartmentLabel(department) : file.departmentName,
          file.financialYear ?? '',
        ]
          .join(' ')
          .toLowerCase();
        return terms.every((term) => text.includes(term));
      });
  }, [allFiles, search, department]);
  const selected = allFiles?.find((file) => file.id === selectedId);
  const searchInput = (
    <div className="w-full sm:w-72">
      <Input
        type="search"
        aria-label="Search file register"
        placeholder="Search File ID, name, or type…"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
    </div>
  );

  return (
    <section className="mb-8">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-medium">{departmentName} file register</h2>
        {searchInput}
      </div>
      {files.isError ? (
        <p className="text-sm">
          {apiErrorMessage(files.error, 'Unable to load the file register.')}
        </p>
      ) : (
        <QmsPreviewTable
          title={`${departmentName} file register`}
          dialogToolbar={searchInput}
          columns={[
            {
              id: 'file',
              header: 'File ID',
              cell: (row) => (
                <button
                  type="button"
                  className="whitespace-nowrap text-left font-medium hover:underline"
                  onClick={(event) => {
                    event.stopPropagation();
                    setSelectedId(row.id);
                  }}
                >
                  {row.fileNumber}
                </button>
              ),
            },
            { id: 'name', header: 'File name', cell: (row) => row.fileName },
            { id: 'type', header: 'File type', cell: (row) => row.fileType },
            ...qmsDepartmentColumns<QmsFile>(departments, (row) => row.departmentName, department),
            { id: 'count', header: 'Documents', cell: (row) => row.documentCount },
            { id: 'year', header: 'Financial year', cell: (row) => row.financialYear ?? '—' },
            {
              id: 'last',
              header: 'Last document added',
              cell: (row) =>
                row.lastDocumentAt ? formatIstDateTime(row.lastDocumentAt) : '—',
            },
            {
              id: 'view',
              header: 'View',
              cell: (row) => (
                <QmsViewButton
                  name={row.fileName}
                  onView={async (preview) => {
                    const result = await fetchFileView(row.id).unwrap();
                    await viewQmsTarget(result.data, preview, {
                      version: async (versionId) => (await fetchVersion(versionId).unwrap()).data,
                      uploaded: async (uploadedDocumentId) =>
                        (await getUploadedDownload(uploadedDocumentId).unwrap()).data,
                    });
                  }}
                />
              ),
            },
          ]}
          rows={rows}
          loading={files.isLoading || (!allFiles && files.isFetching)}
          emptyTitle={search.trim() ? 'No matching files' : 'No files for this department yet'}
          emptyDescription={
            search.trim()
              ? 'Try another File ID, file name, or file type.'
              : 'Files for this department will appear here when documents are issued or registered.'
          }
          onRowClick={(row) => setSelectedId(row.id)}
        />
      )}
      {selected ? (
        <FileDetails
          key={selected.id}
          file={selected}
          highAuthority={highAuthority}
          onClose={() => setSelectedId(null)}
        />
      ) : null}
    </section>
  );
}
