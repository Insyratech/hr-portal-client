'use client';

import Link from 'next/link';
import { useState } from 'react';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { DelayedLoadingOverlay } from '@/components/ui/delayed-loading-overlay';
import { apiErrorMessage } from '@/lib/api-error';
import { useToast } from '@/hooks/use-toast';
import { QmsAccessGuard } from '@/features/qms/qms-access-guard';
import { QmsViewButton } from '@/features/qms/qms-view-button';
import {
  downloadQmsControlledDocument,
  type IssuedQmsForm,
} from '@/features/qms/download-qms-form';
import { viewQmsPolicyTemplate } from '@/features/qms/view-qms-document';
import { useGetQmsControlledDocumentQuery } from '@/store/api/api';

function QmsControlledDocumentBody({ code }: { code: string }) {
  const toast = useToast();
  const { data, isLoading, isError } = useGetQmsControlledDocumentQuery(code, {
    refetchOnMountOrArgChange: true,
  });
  const document = data?.data;
  const [busy, setBusy] = useState(false);
  const [issued, setIssued] = useState<IssuedQmsForm | null>(null);

  async function onDownload() {
    if (!document?.code) return;
    setBusy(true);
    try {
      const result = await downloadQmsControlledDocument(document.code);
      setIssued(result);
      toast.success(`Downloaded ${result.documentId}.`);
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to download the document.'));
    } finally {
      setBusy(false);
    }
  }

  if (isLoading) return <p className="text-sm text-muted">Loading document…</p>;
  if (isError || !document) return <p className="text-sm">Unable to load this document.</p>;

  const submitHref = issued
    ? `/qms/submissions/new?code=${encodeURIComponent(issued.documentId)}&name=${encodeURIComponent(issued.documentTitle)}&departmentId=${encodeURIComponent(document.departmentId)}`
    : '/qms/submissions/new';

  return (
    <>
      <DelayedLoadingOverlay active={busy} />
      <PageHeader kicker="QMS" title={document.name} />
      <p className="mb-6 max-w-2xl text-sm text-muted">
        File ID {document.fileNumber}. Document ID {document.documentId} stays the same until the
        version changes. Download records this copy in the master register. Sign the PDF, then submit
        the signed copy.
      </p>
      <dl className="mb-6 grid max-w-2xl gap-2 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-muted">Type</dt>
          <dd>{document.documentType}</dd>
        </div>
        <div>
          <dt className="text-muted">Version</dt>
          <dd>{document.version ?? '—'}</dd>
        </div>
        <div>
          <dt className="text-muted">File ID</dt>
          <dd>{document.fileNumber}</dd>
        </div>
        <div>
          <dt className="text-muted">Document ID</dt>
          <dd>{document.documentId ?? '—'}</dd>
        </div>
      </dl>
      <div className="flex flex-wrap gap-2">
        <QmsViewButton
          name={document.name}
          disabled={!document.downloadable}
          onView={(preview) => viewQmsPolicyTemplate(document.code!, preview)}
        />
        <Button type="button" onClick={() => void onDownload()} disabled={busy || !document.downloadable}>
          {busy ? 'Downloading…' : 'Download document'}
        </Button>
        <Button asChild type="button" variant="outline">
          <Link href={`/qms/forms?departmentId=${encodeURIComponent(document.departmentId)}`}>
            Back to documents
          </Link>
        </Button>
      </div>
      {issued ? (
        <div className="mt-6 rounded border border-border p-4 text-sm">
          <p>Document ID: {issued.documentId}</p>
          <p>File ID: {issued.fileNumber}</p>
          <p className="mt-2 text-muted">Sign the PDF, then submit the signed copy for review.</p>
          <Button asChild type="button" size="sm" className="mt-3">
            <Link href={submitHref}>Submit signed copy</Link>
          </Button>
        </div>
      ) : null}
    </>
  );
}

export function QmsControlledDocumentPage({ code }: { code: string }) {
  return (
    <QmsAccessGuard>
      <QmsControlledDocumentBody code={code} />
    </QmsAccessGuard>
  );
}
