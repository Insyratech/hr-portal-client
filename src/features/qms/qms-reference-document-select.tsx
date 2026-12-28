'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { QmsFormTemplate } from '@/types/api';

export function referenceDocumentPayload(
  form: QmsFormTemplate,
  fields: FormData,
): Record<string, string> {
  if (!form.referenceDocuments) return {};
  if (form.referenceDocuments.length === 0) {
    return { manualReference: String(fields.get('manualReference') ?? '').trim() };
  }
  return { referenceDocumentId: String(fields.get('referenceDocumentId') ?? '') };
}

export function QmsReferenceDocumentSelect({ form }: { form: QmsFormTemplate }) {
  const [selectedId, setSelectedId] = useState('');
  if (!form.referenceDocuments) return null;

  const documents = form.referenceDocuments;
  const selected = documents.find((document) => document.id === selectedId);

  if (documents.length === 0) {
    return (
      <div className="max-w-2xl">
        <Label htmlFor="manualReference">Audit criteria / SOP references</Label>
        <Input
          id="manualReference"
          name="manualReference"
          required
          maxLength={200}
          autoComplete="off"
          placeholder="Enter reference document name, ID, or SOP"
          aria-describedby="manualReference-help"
          onChange={(event) => {
            const input = event.currentTarget;
            input.setCustomValidity(
              input.value && !input.value.trim() ? 'Enter a reference document or SOP.' : '',
            );
          }}
        />
        <p id="manualReference-help" className="mt-2 text-sm text-muted">
          No approved documents are available in {form.departmentName}. Enter the reference for this
          form, or{' '}
          <Link
            href={`/qms/submissions/new?departmentId=${encodeURIComponent(form.departmentId)}`}
            className="underline"
          >
            upload a document
          </Link>{' '}
          for approval.
        </p>
      </div>
    );
  }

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
    </div>
  );
}
