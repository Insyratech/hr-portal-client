export const TESTING_CONSUMABLES_CODE = 'TESTING_CONSUMABLES';
export const TESTING_CONSUMABLES_MAX_ITEMS = 30;
export const TESTING_CONSUMABLES_STARTER_COUNT = 14;
export const TESTING_CONSUMABLES_USAGE =
  'All the above-listed testing consumables pipette tips (10 µl, 200 µl, 1000 µl with and without filters), plasticware (1.5 ml tubes, 0.5 ml tubes, PCR tubes, Pasteur pipettes), and reagents (Master Mix, Nuclease Free Water, Agarose Powder, and 1X TAE Buffer), it has been used in this batch.';

export type TestingConsumablesItem = {
  description: string;
  make: string;
  catalogNumber: string;
  quantity: string;
};

export type TestingConsumablesPayload = {
  refId: string;
  batchId: string;
  formDate: string;
  items: TestingConsumablesItem[];
  verifiedName: string;
  verifiedDesignation: string;
};

export type TestingConsumablesRecord = {
  id: string;
  departmentId: string;
  fileNumber: string;
  documentId: string;
  version: string;
  status: 'draft' | 'completed';
  createdByName: string;
  createdByDesignation: string;
  payload: TestingConsumablesPayload;
  startedAt: string;
  updatedAt: string;
  completedAt: string | null;
  uploaded: boolean;
};

export type TestingConsumablesList = {
  records: TestingConsumablesRecord[];
};

export type TestingConsumablesLookups = {
  references: Array<{ fileNumber: string; fileName: string }>;
  employees: Array<{ id: string; name: string; designation: string }>;
};

export function emptyTestingConsumablesItem(): TestingConsumablesItem {
  return { description: '', make: '', catalogNumber: '', quantity: '' };
}
