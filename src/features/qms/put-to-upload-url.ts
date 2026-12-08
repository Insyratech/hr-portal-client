/**
 * PUT a file to an opaque upload URL (GCS V4 signed URL or QMS stub).
 * Do not use Supabase `uploadToSignedUrl` here — QMS storage is not Supabase-bound.
 */
export async function putToUploadUrl(input: {
  uploadUrl: string;
  file: Blob;
  requiredHeaders?: Record<string, string>;
}): Promise<void> {
  const headers = new Headers(input.requiredHeaders ?? {});
  if (!headers.has('Content-Type')) {
    headers.set('Content-Type', input.file.type || 'application/octet-stream');
  }

  const response = await fetch(input.uploadUrl, {
    method: 'PUT',
    headers,
    body: input.file,
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new Error(
      detail.trim() || `Upload failed with status ${response.status}.`,
    );
  }
}

export type QmsUploadSessionLike = {
  objectId: string;
  uploadUrl: string;
  requiredHeaders: Record<string, string>;
  contentType: string;
  expectedSizeBytes: number;
};

/**
 * Full Phase C client flow: obtain session → opaque PUT → complete.
 * `createSession` / `complete` are injected so callers use RTK mutations.
 */
export async function uploadQmsFile(input: {
  file: File;
  createSession: () => Promise<QmsUploadSessionLike>;
  complete: (objectId: string, sha256?: string) => Promise<unknown>;
}): Promise<{ objectId: string }> {
  const session = await input.createSession();
  if (input.file.size !== session.expectedSizeBytes) {
    throw new Error('File size changed before upload. Try again.');
  }
  await putToUploadUrl({
    uploadUrl: session.uploadUrl,
    file: input.file,
    requiredHeaders: session.requiredHeaders,
  });
  await input.complete(session.objectId);
  return { objectId: session.objectId };
}
