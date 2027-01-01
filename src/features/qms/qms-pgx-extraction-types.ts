export const PGX_EXTRACTION_CODE = 'PGX_AUTOMATED_EXTRACTION';
export const PGX_EXTRACTION_SAMPLE_STARTER = 10;
export const PGX_EXTRACTION_MAX_SAMPLES = 48;
export const PGX_EXTRACTION_PLATE_ROWS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'] as const;
export const PGX_EXTRACTION_PLATE_COLUMNS = 6;
export const PGX_EXTRACTION_OBJECTIVE =
  'To perform DNA extraction to obtain pure and high-quality DNA from the saliva/ blood sample for downstream pharmacogenetic testing and analysis.';
export const PGX_EXTRACTION_PROTOCOL = [
  {
    title: 'I - Program Setup A',
    text: 'Power ON Extractor → Settings → UV ON (10 min) + Light OFF → UV OFF + Light ON',
  },
  {
    title: 'Program Setup B',
    text: 'Load Reagents into Plate → Place the plate inside extractor → Run → Select Program (Extractor) → Confirm Run → End',
  },
  {
    title: 'III – Program end',
    text: 'Stop Run Dialog Appears → Confirm Stop → Remove Plate from Extractor → Light OFF → UV ON (10 min) → End',
  },
  {
    title: 'IV – Elution',
    text: 'Transfer the extracted DNA from elution well into 1.5 mL centrifuge tubes and label each tube with the Lab ID and date.',
  },
] as const;
export const PGX_EXTRACTION_VOLUMES = [
  'Magnetic beads - 100 µl',
  'Sample - 0.4ml',
  'Proteinase K - 20 µl',
  'Digestion Buffer- 400 µl',
  'Wash Buffer I- 600 µl',
  'Wash Buffer II- 600 µl',
  'Elution buffer-100 µl',
] as const;

export type PgxExtractionSample = {
  sampleId: string;
  labId: string;
  sampleType: string;
  label: string;
  wellNo: string;
};

export type PgxExtractionReagent = {
  description: string;
  make: string;
  catalogNumber: string;
  volume: string;
};

export type PgxExtractionInstrument = {
  description: string;
  make: string;
  idNo: string;
};

export type PgxExtractionPlastic = {
  description: string;
  catalogNumber: string;
  make: string;
  quantity: string;
};

export type PgxExtractionPayload = {
  refId: string;
  name: string;
  designation: string;
  employeeId: string;
  testName: string;
  testNo: string;
  formDate: string;
  qcBatch: string;
  reagents: PgxExtractionReagent[];
  instruments: PgxExtractionInstrument[];
  plastics: PgxExtractionPlastic[];
  samples: PgxExtractionSample[];
  plates: string[][][];
  gelPercent: string;
  gelStatus: string;
  bufferStatus: string;
  samplesPassed: string;
  result: string;
  performedBy: string;
  verifiedBy: string;
};

export type PgxExtractionRecord = {
  id: string;
  departmentId: string;
  fileNumber: string;
  documentId: string;
  version: string;
  status: 'draft' | 'completed';
  createdByName: string;
  createdByDesignation: string;
  payload: PgxExtractionPayload;
  startedAt: string;
  updatedAt: string;
  completedAt: string | null;
  uploaded: boolean;
};

export type PgxExtractionList = {
  records: PgxExtractionRecord[];
};

export type PgxExtractionLookups = {
  references: Array<{ fileNumber: string; fileName: string }>;
  employees: Array<{ id: string; name: string; designation: string; employeeId: string }>;
};

export function emptyPgxExtractionSample(): PgxExtractionSample {
  return { sampleId: '', labId: '', sampleType: '', label: '', wellNo: '' };
}
