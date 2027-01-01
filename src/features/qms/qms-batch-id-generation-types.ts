export const BATCH_ID_GENERATION_CODE = 'BATCH_ID_GENERATION';
export const BATCH_ID_GENERATION_MAX_SAMPLES = 20;
export const BATCH_ID_GENERATION_PGX_TESTS = ['PGx Cardio', 'Comprehensive panel'] as const;

export type BatchIdGenerationRemark = '' | 'Passed' | 'Failed';

export type BatchIdGenerationSampleRow = {
  date: string;
  sampleId: string;
  labId: string;
  pgxTest: string;
  receivedOn: string;
  isolatedOn: string;
  remarks: BatchIdGenerationRemark;
  testResult: string;
};

export type BatchIdGenerationPayload = {
  refId: string;
  letterDate: string;
  batchId: string;
  samples: BatchIdGenerationSampleRow[];
  signatureName: string;
  signatureDesignation: string;
};

export type BatchIdGenerationRecord = {
  id: string;
  departmentId: string;
  fileNumber: string;
  documentId: string;
  version: string;
  status: 'draft' | 'completed';
  createdByName: string;
  createdByDesignation: string;
  payload: BatchIdGenerationPayload;
  startedAt: string;
  updatedAt: string;
  completedAt: string | null;
  uploaded: boolean;
};

export type BatchIdGenerationList = {
  records: BatchIdGenerationRecord[];
};

export type BatchIdGenerationLookups = {
  references: Array<{ fileNumber: string; fileName: string }>;
  employees: Array<{ id: string; name: string; designation: string }>;
};

export function emptyBatchIdGenerationSampleRow(): BatchIdGenerationSampleRow {
  return {
    date: '',
    sampleId: '',
    labId: '',
    pgxTest: '',
    receivedOn: '',
    isolatedOn: '',
    remarks: '',
    testResult: '',
  };
}
