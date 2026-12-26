import { getSupabaseBrowserClient } from '@/lib/supabase';
import { isSupabaseBrowserConfigured } from '@/lib/env';

function isSupabaseSignedUpload(url: string): boolean {
  return url.includes('/storage/v1/');
}

export async function uploadToSignedSession(input: {
  uploadUrl?: string | null;
  path: string;
  token: string;
  bucket: string;
  file: File;
}): Promise<void> {
  const uploadUrl = input.uploadUrl?.trim() ?? '';
  if (uploadUrl && !isSupabaseSignedUpload(uploadUrl)) {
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
    return;
  }

  if (!isSupabaseBrowserConfigured()) {
    throw new Error('File upload is not configured.');
  }

  const { error } = await getSupabaseBrowserClient()
    .storage.from(input.bucket)
    .uploadToSignedUrl(input.path, input.token, input.file);
  if (error) {
    throw error;
  }
}
