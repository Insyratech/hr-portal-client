export const BMR_CODE = 'REAGENT_BMR';
export const TESTING_BMR_CODE = 'TESTING_BMR';
export const PRODUCTION_BMR_CODE = 'PRODUCTION_BMR';

export function isBmrCode(code: string): boolean {
  return code === BMR_CODE || code === TESTING_BMR_CODE || code === PRODUCTION_BMR_CODE;
}

export type BmrMaterial = {
  material: string;
  reagent: string;
  lotNumber: string;
  manufacturer: string;
  expiryDate: string;
};

export type BmrCalculation = {
  calculation: string;
  reagent: string;
  theoreticalAmount: string;
  actualAmount: string;
  units: string;
};

export type BmrInitialData = {
  reagentName: string;
  documentReference: string;
  batchId: string;
  preparationDate: string;
  startTime: string;
  materials: BmrMaterial[];
  calculations: BmrCalculation[];
};

export type BmrPerson = {
  name: string;
  employeeNumber: string;
  role: string;
  date: string;
};

export type BmrQcData = {
  endTime: string;
  measurementTemperature: string;
  appearance: '' | 'Pass' | 'Fail';
  sterilized: '' | 'Yes' | 'No';
  autoclaveId: string;
  postAutoclavePh: string;
  preparedVolume: string;
  storage: string;
  labelApplied: '' | 'Yes' | 'No';
  labelVerifiedBy: string;
  operator: BmrPerson;
  secondPerson: BmrPerson;
  reviewer: BmrPerson;
  deviation: '' | 'none' | 'recorded';
  ncrNumber: string;
};

export type BmrRecord = {
  id: string;
  departmentId: string;
  templateCode: string;
  fileNumber: string;
  documentId: string;
  version: string;
  status: 'processing' | 'completed';
  initial: BmrInitialData;
  qc: BmrQcData | null;
  startedAt: string;
  completedAt: string | null;
  uploaded: boolean;
};

export type BmrList = {
  records: BmrRecord[];
  operator: Omit<BmrPerson, 'date'>;
};
