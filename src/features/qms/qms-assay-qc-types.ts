export const ASSAY_QC_CODE = 'ASSAY_SPECIFIC_QC';
export const ASSAY_QC_TYPE = 'Weekly QC';
export const ASSAY_QC_CHECKLIST = [
  { key: 'sopAvailable', label: 'Current approved SOP and assay version available' },
  { key: 'sampleIdentity', label: 'Sample identity and required material verified' },
  { key: 'reagentsExpiry', label: 'Reagents within expiry and acceptable condition' },
  { key: 'instrumentCalibration', label: 'Instrument status / calibration verified' },
  { key: 'controlsIncluded', label: 'Required positive / negative / NTC controls included as applicable' },
  { key: 'testingPerSop', label: 'Testing performed according to the approved assay SOP' },
  { key: 'rawDataSaved', label: 'Raw data saved and linked to this QC record' },
] as const;
export const ASSAY_QC_RUN_CONTROLS = [
  { key: 'positive', label: 'Positive control' },
  { key: 'negative', label: 'Negative control / NTC' },
  { key: 'assaySpecific', label: 'Assay-specific performance' },
  { key: 'other', label: 'Other acceptance criterion' },
] as const;

export type AssayQcChecklistKey = (typeof ASSAY_QC_CHECKLIST)[number]['key'];
export type AssayQcRunControlKey = (typeof ASSAY_QC_RUN_CONTROLS)[number]['key'];

export type AssayQcLotSelection = {
  lotId: string;
  name: string;
  brandName: string;
  catalogNumber: string;
  labId: string;
  manufacturerLot: string;
  batchNo: string;
  expiryDate: string;
};

export type AssayQcPlasticSelection = {
  stockId: string;
  name: string;
  brandName: string;
  catalogNumber: string;
  stockCode: string;
  manufacturer: string;
  sizeLabel: string;
};

export type AssayQcInstrumentSelection = {
  instrumentId: string;
  description: string;
  make: string;
  idNo: string;
  calibrationDue: string;
};

export type AssayQcPhase1 = {
  assay: string;
  qcType: string;
  targetCount: number;
  applicableSop: string;
  technician: string;
  qcDate: string;
  qcTime: string;
  monitoringPeriod: string;
  reviewer: string;
  patientLabId: string;
  originalTestDate: string;
  genotypingBatch: string;
  originalResults: string;
  sampleType: '' | 'Retained DNA' | 'Extracted DNA' | 'Other';
  sampleTypeOther: string;
  storageCondition: string;
  eligibilityVerified: '' | 'Yes' | 'No';
  eligibilityReason: string;
  instruments: AssayQcInstrumentSelection[];
  masterMix: AssayQcLotSelection | null;
  primers: AssayQcLotSelection | null;
  otherReagent: AssayQcLotSelection | null;
  checklist: Record<AssayQcChecklistKey, { answer: '' | 'Yes' | 'No' | 'N/A'; remarks: string }>;
  runControls: Record<
    AssayQcRunControlKey,
    { expected: string; observed: string; acceptable: '' | 'Yes' | 'No' | 'N/A' }
  >;
};

export type AssayQcPhase2 = {
  rows: Array<{
    target: string;
    originalResult: string;
    qcResult: string;
    concordant: '' | 'Yes' | 'No';
    rawDataReference: string;
  }>;
  deviation: string;
};

export type AssayQcPhase3 = {
  samples: Array<{
    sampleNo: string;
    sample: string;
    sampleType: string;
    date: string;
    remarks: string;
  }>;
  protocolDuration: string;
  startTime: string;
  endTime: string;
  protocolNotes: string;
  materials: AssayQcLotSelection[];
  plastics: AssayQcPlasticSelection[];
  instruments: AssayQcInstrumentSelection[];
};

export type AssayQcImage = {
  id: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  sortOrder: number;
};

export type AssayQcRecord = {
  id: string;
  departmentId: string;
  fileNumber: string;
  documentId: string;
  version: string;
  status: 'draft' | 'completed';
  completedPhase: number;
  createdByName: string;
  createdByDesignation: string;
  phase1: AssayQcPhase1;
  phase2: AssayQcPhase2;
  phase3: AssayQcPhase3;
  images: AssayQcImage[];
  startedAt: string;
  updatedAt: string;
  completedAt: string | null;
  uploaded: boolean;
};

export type AssayQcList = {
  records: AssayQcRecord[];
  technician: string;
};

export type AssayQcLookups = {
  lots: AssayQcLotSelection[];
  plastics: AssayQcPlasticSelection[];
  instruments: AssayQcInstrumentSelection[];
};

export function emptyPhase2(targetCount: number): AssayQcPhase2 {
  return {
    rows: Array.from({ length: targetCount }, (_, index) => ({
      target: String(index + 1),
      originalResult: '',
      qcResult: '',
      concordant: '',
      rawDataReference: '',
    })),
    deviation: '',
  };
}
