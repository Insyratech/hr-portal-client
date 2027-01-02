import { clientEnv } from '@/lib/env';
import { readHrAccessToken } from '@/lib/hr-auth';
import type { ApiFailure } from '@/types/api';

export type IssuedQmsForm = {
  documentId: string;
  fileNumber: string;
  documentTitle: string;
};

async function authorizedFetch(path: string, init?: RequestInit): Promise<Response> {
  const token = readHrAccessToken();
  const response = await fetch(`${clientEnv.apiUrl}${path}`, {
    ...init,
    headers: {
      ...(init?.headers ?? {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  if (!response.ok) {
    let message = 'Request failed.';
    try {
      const payload = (await response.json()) as ApiFailure;
      if (!payload.success) message = payload.error.message;
    } catch {
      message = 'Unable to download the form.';
    }
    throw new Error(message);
  }
  return response;
}

function saveBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

export async function downloadQmsForm(
  code: string,
  body: Record<string, unknown>,
): Promise<IssuedQmsForm> {
  const response = await authorizedFetch(`/api/v1/qms/forms/${code}/issue`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const documentId = response.headers.get('X-Qms-Document-Id') ?? '';
  const fileNumber = response.headers.get('X-Qms-File-Number') ?? '';
  const documentTitle = decodeURIComponent(response.headers.get('X-Qms-Document-Title') ?? '');
  const blob = await response.blob();
  saveBlob(blob, `${documentId.replaceAll('/', '-') || code}.pdf`);
  return { documentId, fileNumber, documentTitle };
}

export async function downloadQmsControlledDocument(code: string): Promise<IssuedQmsForm> {
  const response = await authorizedFetch(
    `/api/v1/qms/controlled-documents/${encodeURIComponent(code)}/issue`,
    { method: 'POST' },
  );
  const documentId = response.headers.get('X-Qms-Document-Id') ?? '';
  const fileNumber = response.headers.get('X-Qms-File-Number') ?? '';
  const documentTitle = decodeURIComponent(response.headers.get('X-Qms-Document-Title') ?? '');
  const blob = await response.blob();
  saveBlob(blob, `${documentId.replaceAll('/', '-') || code}.pdf`);
  return { documentId, fileNumber, documentTitle };
}

export async function downloadQmsBmr(id: string, documentId: string): Promise<void> {
  const response = await authorizedFetch(`/api/v1/qms/bmr/${encodeURIComponent(id)}/pdf`);
  saveBlob(await response.blob(), `${documentId.replaceAll('/', '-')}.pdf`);
}

export async function downloadQmsAssayQc(id: string, documentId: string): Promise<void> {
  const response = await authorizedFetch(`/api/v1/qms/assay-qc/${encodeURIComponent(id)}/pdf`);
  saveBlob(await response.blob(), `${documentId.replaceAll('/', '-')}.pdf`);
}

export async function downloadQmsExperimentPlanning(id: string, documentId: string): Promise<void> {
  const response = await authorizedFetch(`/api/v1/qms/experiment-planning/${encodeURIComponent(id)}/pdf`);
  saveBlob(await response.blob(), `${documentId.replaceAll('/', '-')}.pdf`);
}

export async function downloadQmsBatchCoverLetter(id: string, documentId: string): Promise<void> {
  const response = await authorizedFetch(`/api/v1/qms/batch-cover-letter/${encodeURIComponent(id)}/pdf`);
  saveBlob(await response.blob(), `${documentId.replaceAll('/', '-')}.pdf`);
}

export async function downloadQmsBatchIdGeneration(id: string, documentId: string): Promise<void> {
  const response = await authorizedFetch(
    `/api/v1/qms/batch-id-generation/${encodeURIComponent(id)}/pdf`,
  );
  saveBlob(await response.blob(), `${documentId.replaceAll('/', '-')}.pdf`);
}

export async function downloadQmsFileClosureCertificate(id: string, documentId: string): Promise<void> {
  const response = await authorizedFetch(
    `/api/v1/qms/file-closure-certificate/${encodeURIComponent(id)}/pdf`,
  );
  saveBlob(await response.blob(), `${documentId.replaceAll('/', '-')}.pdf`);
}

export async function downloadQmsTestingConsumables(id: string, documentId: string): Promise<void> {
  const response = await authorizedFetch(
    `/api/v1/qms/testing-consumables/${encodeURIComponent(id)}/pdf`,
  );
  saveBlob(await response.blob(), `${documentId.replaceAll('/', '-')}.pdf`);
}

export async function downloadQmsPgxExtraction(id: string, documentId: string): Promise<void> {
  const response = await authorizedFetch(
    `/api/v1/qms/pgx-extraction/${encodeURIComponent(id)}/pdf`,
  );
  saveBlob(await response.blob(), `${documentId.replaceAll('/', '-')}.pdf`);
}

export async function downloadQmsPgxManualExtraction(id: string, documentId: string): Promise<void> {
  const response = await authorizedFetch(
    `/api/v1/qms/pgx-manual-extraction/${encodeURIComponent(id)}/pdf`,
  );
  saveBlob(await response.blob(), `${documentId.replaceAll('/', '-')}.pdf`);
}

export async function downloadQmsDailySampleProcessing(id: string, documentId: string): Promise<void> {
  const response = await authorizedFetch(
    `/api/v1/qms/daily-sample-processing/${encodeURIComponent(id)}/pdf`,
  );
  saveBlob(await response.blob(), `${documentId.replaceAll('/', '-')}.pdf`);
}

export async function downloadQmsChangeControl(id: string, documentId: string): Promise<void> {
  const response = await authorizedFetch(
    `/api/v1/qms/change-control/${encodeURIComponent(id)}/pdf`,
  );
  saveBlob(await response.blob(), `${documentId.replaceAll('/', '-')}.pdf`);
}

export async function downloadQmsFormRegister(scope?: {
  parentCode?: string;
  departmentId?: string;
}): Promise<void> {
  const params = new URLSearchParams();
  if (scope?.parentCode) params.set('parent', scope.parentCode);
  if (scope?.departmentId) params.set('departmentId', scope.departmentId);
  const query = params.toString();
  const response = await authorizedFetch(
    `/api/v1/qms/forms/register.xlsx${query ? `?${query}` : ''}`,
  );
  const blob = await response.blob();
  saveBlob(blob, 'qms-master-register.xlsx');
}
