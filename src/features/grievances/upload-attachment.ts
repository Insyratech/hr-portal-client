import { uploadToSignedSession } from '@/lib/signed-upload';
import type { ApiSuccess, GrievanceUploadSession } from '@/types/api';

type CreateAttachment = (arg: {
  id: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
}) => { unwrap: () => Promise<ApiSuccess<GrievanceUploadSession>> };

export async function uploadGrievanceFile(
  createAttachment: CreateAttachment,
  grievanceId: string,
  file: File,
): Promise<void> {
  const session = await createAttachment({
    id: grievanceId,
    fileName: file.name,
    contentType: file.type || 'application/octet-stream',
    sizeBytes: file.size,
  }).unwrap();

  await uploadToSignedSession({
    uploadUrl: session.data.uploadUrl,
    path: session.data.path,
    token: session.data.token,
    bucket: 'grievance-attachments',
    file,
  });
}
