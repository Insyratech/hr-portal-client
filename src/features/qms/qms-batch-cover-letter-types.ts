export const BATCH_COVER_LETTER_CODE = 'BATCH_COVER_LETTER';
export const BATCH_COVER_LETTER_MAX_RESULTS = 20;
export const BATCH_COVER_LETTER_ASSAYS = [
  'A0',
  'A1',
  'A2',
  'A3',
  'A4',
  'A5',
  'A6',
  'A7',
  'A8',
  'A9',
] as const;

export type BatchCoverLetterAssay = (typeof BATCH_COVER_LETTER_ASSAYS)[number];
export type BatchCoverLetterResultValue = '' | 'Pass' | 'Fail';

export type BatchCoverLetterBatchRow = {
  date: string;
  batchId: string;
  employeeName: string;
  testPerformed: string;
};

export type BatchCoverLetterResultRow = {
  sampleId: string;
  results: Record<BatchCoverLetterAssay, BatchCoverLetterResultValue>;
};

export type BatchCoverLetterPayload = {
  refId: string;
  letterDate: string;
  batches: BatchCoverLetterBatchRow[];
  results: BatchCoverLetterResultRow[];
  signatureName: string;
};

export type BatchCoverLetterRecord = {
  id: string;
  departmentId: string;
  fileNumber: string;
  documentId: string;
  version: string;
  status: 'draft' | 'completed';
  createdByName: string;
  createdByDesignation: string;
  payload: BatchCoverLetterPayload;
  startedAt: string;
  updatedAt: string;
  completedAt: string | null;
  uploaded: boolean;
};

export type BatchCoverLetterList = {
  records: BatchCoverLetterRecord[];
};

export type BatchCoverLetterLookups = {
  references: Array<{ fileNumber: string; fileName: string }>;
  employees: Array<{ id: string; name: string }>;
};

export function emptyBatchCoverLetterResults(): Record<
  BatchCoverLetterAssay,
  BatchCoverLetterResultValue
> {
  return Object.fromEntries(BATCH_COVER_LETTER_ASSAYS.map((assay) => [assay, ''])) as Record<
    BatchCoverLetterAssay,
    BatchCoverLetterResultValue
  >;
}

export function emptyBatchCoverLetterResultRow(): BatchCoverLetterResultRow {
  return { sampleId: '', results: emptyBatchCoverLetterResults() };
}
