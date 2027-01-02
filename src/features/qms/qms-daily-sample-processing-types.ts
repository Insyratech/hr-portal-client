export const DAILY_SAMPLE_PROCESSING_CODE = 'DAILY_SAMPLE_PROCESSING_REPORT';
export const DAILY_SAMPLE_PROCESSING_MAX_BATCH_ROWS = 40;
export const DAILY_SAMPLE_PROCESSING_MAX_SAMPLE_ROWS = 40;
export const DAILY_SAMPLE_PROCESSING_MAX_FAILURE_ROWS = 20;
export const DAILY_SAMPLE_PROCESSING_STATUSES = [
  'Pass',
  'Fail',
  'Repeat',
  'Pending',
  'On Hold',
] as const;
export const DAILY_SAMPLE_PROCESSING_SUMMARY = [
  { key: 'samplesReceived', label: 'Total Samples Received' },
  { key: 'samplesAccepted', label: 'Samples Accepted' },
  { key: 'samplesRejected', label: 'Samples Rejected at Receipt' },
  { key: 'processedDnaExtraction', label: 'Total Samples Processed for DNA Extraction' },
  { key: 'passedExtractionQc', label: 'No. of Samples Passed Extraction QC' },
  { key: 'processedA1A6', label: 'Total Samples Processed for A1 - A6' },
  { key: 'processedA7', label: 'Total Samples Processed for A7 (Clopidogrel)' },
  { key: 'processedA8', label: 'Total Samples Processed for A8 (TPMT)' },
  { key: 'processedA9', label: 'Total Samples Processed for A9 (DPYD)' },
  { key: 'samplesFailed', label: 'Samples Failed' },
  { key: 'samplesRepeated', label: 'Samples Repeated' },
  { key: 'samplesPending', label: 'Samples Pending / On Hold' },
] as const;

export type DailySampleProcessingStatus = (typeof DAILY_SAMPLE_PROCESSING_STATUSES)[number] | '';

export type DailySampleProcessingBatchRow = {
  dnaExtractionBatch: string;
  genotypingBatch: string;
  sampleId: string;
  testRequested: string;
  assay: string;
};

export type DailySampleProcessingSampleRow = {
  sampleId: string;
  assayProcessed: string;
  status: DailySampleProcessingStatus;
};

export type DailySampleProcessingAssayRow = {
  assay: string;
  processed: string;
  successful: string;
  failed: string;
  repeated: string;
};

export type DailySampleProcessingFailureRow = {
  sampleId: string;
  assay: string;
  reason: string;
  actionTaken: string;
};

export type DailySampleProcessingSummaryRow = {
  key: string;
  count: string;
  remarks: string;
};

export type DailySampleProcessingPayload = {
  refId: string;
  reportDate: string;
  processedOn: string;
  batchRows: DailySampleProcessingBatchRow[];
  summaryRows: DailySampleProcessingSummaryRow[];
  sampleRows: DailySampleProcessingSampleRow[];
  assayRows: DailySampleProcessingAssayRow[];
  failureRows: DailySampleProcessingFailureRow[];
  remarks: string;
  preparedName: string;
  preparedDesignation: string;
};

export type DailySampleProcessingRecord = {
  id: string;
  departmentId: string;
  fileNumber: string;
  documentId: string;
  version: string;
  status: 'draft' | 'completed';
  createdByName: string;
  createdByDesignation: string;
  payload: DailySampleProcessingPayload;
  startedAt: string;
  updatedAt: string;
  completedAt: string | null;
  uploaded: boolean;
};

export type DailySampleProcessingList = {
  records: DailySampleProcessingRecord[];
};

export type DailySampleProcessingLookups = {
  references: Array<{ fileNumber: string; fileName: string }>;
  employees: Array<{ id: string; name: string; designation: string }>;
};

export function emptyDailySampleProcessingBatchRow(): DailySampleProcessingBatchRow {
  return {
    dnaExtractionBatch: '',
    genotypingBatch: '',
    sampleId: '',
    testRequested: '',
    assay: '',
  };
}

export function emptyDailySampleProcessingSampleRow(): DailySampleProcessingSampleRow {
  return { sampleId: '', assayProcessed: '', status: '' };
}

export function emptyDailySampleProcessingFailureRow(): DailySampleProcessingFailureRow {
  return { sampleId: '', assay: '', reason: '', actionTaken: '' };
}

export function summaryLabel(key: string): string {
  return DAILY_SAMPLE_PROCESSING_SUMMARY.find((row) => row.key === key)?.label ?? key;
}
