export async function uploadToSignedSession(input: {
  uploadUrl?: string | null;
  path: string;
  token: string;
  bucket: string;
  file: File;
}): Promise<void> {
  const uploadUrl = input.uploadUrl?.trim() ?? '';
  if (!uploadUrl) {
    throw new Error('File upload is not configured.');
  }

  const response = await fetch(uploadUrl, {
    method: 'PUT',
    headers: {
      'Content-Type': input.file.type || 'application/octet-stream',
    },
    body: input.file,
  });
  if (!response.ok) {
    throw new Error(`Upload failed with status ${response.status}.`);
  }
}
