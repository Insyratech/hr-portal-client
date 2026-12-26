import { uploadToSignedSession } from '@/lib/signed-upload';
import type { ApiSuccess, WeeklyWorkUpdateUploadSession } from '@/types/api';

type CreateUpload = (arg: {
  fileName: string;
  contentType: string;
  sizeBytes: number;
}) => { unwrap: () => Promise<ApiSuccess<WeeklyWorkUpdateUploadSession>> };

export async function uploadWeeklyWorkUpdate(
  createUpload: CreateUpload,
  file: File,
): Promise<WeeklyWorkUpdateUploadSession> {
  const session = await createUpload({
    fileName: file.name,
    contentType: file.type || 'application/octet-stream',
    sizeBytes: file.size,
  }).unwrap();

  await uploadToSignedSession({
    uploadUrl: session.data.uploadUrl,
    path: session.data.path,
    token: session.data.token,
    bucket: session.data.bucket,
    file,
  });
  return session.data;
}
