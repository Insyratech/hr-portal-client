import { clientEnv } from '@/lib/env';
import { readHrAccessToken } from '@/lib/hr-auth';
import {
  reservePdfPreviewWindow,
  revokePdfPreviewUrl,
  showPdfPreview,
} from '@/lib/open-pdf-preview';
import { openQmsDocumentView } from '@/features/qms/open-qms-document';
import type { ApiFailure, QmsStorageDownloadSession, QmsViewTarget } from '@/types/api';

const OFFICE_EXT = /\.(docx?|xlsx?|pptx?)$/i;
const OFFICE_MIME =
  /^(application\/(msword|vnd\.ms-excel|vnd\.ms-powerpoint|vnd\.openxmlformats-officedocument))/i;

function isOfficeDocument(fileName?: string | null, contentType?: string | null): boolean {
  if (fileName && OFFICE_EXT.test(fileName)) return true;
  if (contentType && OFFICE_MIME.test(contentType.trim())) return true;
  return false;
}

async function authorizedPdf(path: string): Promise<Blob> {
  const token = readHrAccessToken();
  const response = await fetch(`${clientEnv.apiUrl}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!response.ok) {
    let message = 'Unable to open the document.';
    try {
      const payload = (await response.json()) as ApiFailure;
      if (!payload.success) message = payload.error.message;
    } catch {
      message = 'Unable to open the document.';
    }
    throw new Error(message);
  }
  return response.blob();
}

export function reserveQmsPreviewWindow(): Window {
  const preview = reservePdfPreviewWindow();
  if (!preview) {
    throw new Error('Allow pop-ups to view this document.');
  }
  return preview;
}

export async function viewQmsGeneratedPdf(path: string, preview: Window): Promise<void> {
  try {
    const blob = await authorizedPdf(path);
    const previewUrl = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
    showPdfPreview(preview, previewUrl);
    revokePdfPreviewUrl(previewUrl);
  } catch (cause) {
    preview.close();
    throw cause;
  }
}

export async function viewQmsStoredFile(
  session: Pick<QmsStorageDownloadSession, 'downloadUrl' | 'fileName' | 'contentType'>,
  preview: Window,
): Promise<void> {
  if (isOfficeDocument(session.fileName, session.contentType)) {
    preview.close();
    openQmsDocumentView(session);
    return;
  }
  showPdfPreview(preview, session.downloadUrl);
}

export async function viewQmsFormTemplate(code: string, preview: Window): Promise<void> {
  await viewQmsGeneratedPdf(`/api/v1/qms/forms/${encodeURIComponent(code)}/preview`, preview);
}

export async function viewQmsPolicyTemplate(code: string, preview: Window): Promise<void> {
  await viewQmsGeneratedPdf(
    `/api/v1/qms/controlled-documents/${encodeURIComponent(code)}/preview`,
    preview,
  );
}

export async function viewCompanyPolicyPdf(code: string, preview: Window): Promise<void> {
  await viewQmsGeneratedPdf(`/api/v1/policies/company/${encodeURIComponent(code)}/preview`, preview);
}

export async function viewQmsIssuedDocument(issueId: string, preview: Window): Promise<void> {
  await viewQmsGeneratedPdf(
    `/api/v1/qms/forms/issues/${encodeURIComponent(issueId)}/preview`,
    preview,
  );
}

export async function viewQmsBmrReport(id: string, preview: Window): Promise<void> {
  await viewQmsGeneratedPdf(`/api/v1/qms/bmr/${encodeURIComponent(id)}/pdf`, preview);
}

export async function viewQmsAssayQcReport(id: string, preview: Window): Promise<void> {
  await viewQmsGeneratedPdf(`/api/v1/qms/assay-qc/${encodeURIComponent(id)}/pdf`, preview);
}

export async function viewQmsExperimentPlanningReport(id: string, preview: Window): Promise<void> {
  await viewQmsGeneratedPdf(`/api/v1/qms/experiment-planning/${encodeURIComponent(id)}/pdf`, preview);
}

export async function viewQmsBatchCoverLetterReport(id: string, preview: Window): Promise<void> {
  await viewQmsGeneratedPdf(`/api/v1/qms/batch-cover-letter/${encodeURIComponent(id)}/pdf`, preview);
}

export async function viewQmsBatchIdGenerationReport(id: string, preview: Window): Promise<void> {
  await viewQmsGeneratedPdf(`/api/v1/qms/batch-id-generation/${encodeURIComponent(id)}/pdf`, preview);
}

export async function viewQmsFileClosureCertificateReport(id: string, preview: Window): Promise<void> {
  await viewQmsGeneratedPdf(
    `/api/v1/qms/file-closure-certificate/${encodeURIComponent(id)}/pdf`,
    preview,
  );
}

export async function viewQmsTestingConsumablesReport(id: string, preview: Window): Promise<void> {
  await viewQmsGeneratedPdf(
    `/api/v1/qms/testing-consumables/${encodeURIComponent(id)}/pdf`,
    preview,
  );
}

export async function viewQmsPgxExtractionReport(id: string, preview: Window): Promise<void> {
  await viewQmsGeneratedPdf(`/api/v1/qms/pgx-extraction/${encodeURIComponent(id)}/pdf`, preview);
}

export async function viewQmsPgxManualExtractionReport(id: string, preview: Window): Promise<void> {
  await viewQmsGeneratedPdf(
    `/api/v1/qms/pgx-manual-extraction/${encodeURIComponent(id)}/pdf`,
    preview,
  );
}

export async function viewQmsDailySampleProcessingReport(id: string, preview: Window): Promise<void> {
  await viewQmsGeneratedPdf(
    `/api/v1/qms/daily-sample-processing/${encodeURIComponent(id)}/pdf`,
    preview,
  );
}

export async function viewQmsChangeControlForm(id: string, preview: Window): Promise<void> {
  await viewQmsGeneratedPdf(`/api/v1/qms/change-control/${encodeURIComponent(id)}/pdf`, preview);
}

export async function viewQmsTarget(
  target: QmsViewTarget,
  preview: Window,
  loaders: {
    version: (versionId: string) => Promise<QmsStorageDownloadSession>;
    uploaded: (uploadedDocumentId: string) => Promise<{ downloadUrl: string }>;
  },
): Promise<void> {
  if (target.kind === 'unavailable') {
    preview.close();
    throw new Error(target.message);
  }
  if (target.kind === 'form-template') {
    await viewQmsFormTemplate(target.code, preview);
    return;
  }
  if (target.kind === 'policy-template') {
    await viewQmsPolicyTemplate(target.code, preview);
    return;
  }
  if (target.kind === 'issue') {
    await viewQmsIssuedDocument(target.issueId, preview);
    return;
  }
  if (target.kind === 'version') {
    try {
      await viewQmsStoredFile(await loaders.version(target.versionId), preview);
    } catch (cause) {
      preview.close();
      throw cause;
    }
    return;
  }
  try {
    const uploaded = await loaders.uploaded(target.uploadedDocumentId);
    await viewQmsStoredFile(
      {
        downloadUrl: uploaded.downloadUrl,
        fileName: null,
        contentType: 'application/pdf',
      },
      preview,
    );
  } catch (cause) {
    preview.close();
    throw cause;
  }
}
