'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Label } from '@/components/ui/label';
import type { QmsFormTemplate } from '@/types/api';

export function QmsReferenceDocumentSelect({ form }: { form: QmsFormTemplate }) {
  const [selectedId, setSelectedId] = useState('');
  if (!form.referenceDocuments) return null;

  const documents = form.referenceDocuments;
  const selected = documents.find((document) => document.id === selectedId);

  return (
    <div className="max-w-2xl">
      <Label htmlFor="referenceDocumentId">Audit criteria / SOP references</Label>
      <select
        id="referenceDocumentId"
        name="referenceDocumentId"
        className="h-10 w-full rounded border border-border bg-background px-3 text-sm"
        required
        value={selected?.id ?? ''}
        onChange={(event) => setSelectedId(event.target.value)}
      >
        <option value="" disabled>
          Select reference document
        </option>
        {documents.map((document) => (
          <option key={document.id} value={document.id}>
            {document.documentName} — {document.documentId}
          </option>
        ))}
      </select>
      {selected ? (
        <p className="mt-2 break-all text-sm text-muted">
          Reference Document ID: {selected.documentId}
        </p>
      ) : null}
      {documents.length === 0 ? (
        <p className="mt-2 text-sm text-muted">
          No approved documents are available in {form.departmentName}.{' '}
          <Link
            href={`/qms/submissions/new?departmentId=${encodeURIComponent(form.departmentId)}`}
            className="underline"
          >
            Upload a document
          </Link>{' '}
          and have it approved before downloading this form.
        </p>
      ) : null}
    </div>
  );
}
