export const FILE_CLOSURE_CERTIFICATE_CODE = 'FILE_CLOSURE_CERTIFICATE';
export const FILE_CLOSURE_CERTIFICATE_REASON =
  'Testing for the month has been documented and reviewed.';

export type FileClosureCertificatePayload = {
  refId: string;
  certificateDate: string;
  closedFileName: string;
  closedDepartment: string;
  closureMonth: string;
  sampleIdFrom: string;
  sampleIdTo: string;
  totalSamples: string;
  comprehensivePanelSamples: string;
  specialitySamples: string;
  singleDrugSamples: string;
  rejectedFailedSamples: string;
  retentionPeriod: string;
  maintainedBy: string;
  authorizedName: string;
  authorizedDesignation: string;
  authorizedDate: string;
  qaName: string;
  qaDesignation: string;
  qaDate: string;
};

export type FileClosureCertificateRecord = {
  id: string;
  departmentId: string;
  fileNumber: string;
  documentId: string;
  version: string;
  status: 'draft' | 'completed';
  createdByName: string;
  createdByDesignation: string;
  payload: FileClosureCertificatePayload;
  startedAt: string;
  updatedAt: string;
  completedAt: string | null;
  uploaded: boolean;
};

export type FileClosureCertificateList = {
  records: FileClosureCertificateRecord[];
};

export type FileClosureCertificateLookups = {
  references: Array<{ fileNumber: string; fileName: string }>;
  employees: Array<{ id: string; name: string; designation: string }>;
};
