export const CHANGE_CONTROL_CODE = 'CHANGE_CONTROL_FORM';
export const CHANGE_CONTROL_MAX_ACTION_ROWS = 10;

export const CHANGE_CONTROL_IMPACT_AREAS = [
  { key: 'productQuality', label: 'Product quality and patient safety' },
  { key: 'laboratory', label: 'Laboratory methods and equipment' },
  { key: 'materials', label: 'Materials, suppliers and stock' },
  { key: 'sops', label: 'SOPs, records, software and training' },
  { key: 'regulatory', label: 'Regulatory or customer requirements' },
] as const;

export const CHANGE_CONTROL_CHECKS = [
  { key: 'obsoleteCopies', label: 'Obsolete copies replaced' },
  { key: 'personnelTrained', label: 'Affected personnel trained' },
  { key: 'validation', label: 'Validation or qualification complete' },
  { key: 'approvals', label: 'Approvals and notifications recorded' },
] as const;

export type ChangeControlImpactKey = (typeof CHANGE_CONTROL_IMPACT_AREAS)[number]['key'];
export type ChangeControlCheckKey = (typeof CHANGE_CONTROL_CHECKS)[number]['key'];

export type ChangeControlPayload = {
  refId: string;
  requestedBy: string;
  requestDate: string;
  changeTitle: string;
  affectedItem: string;
  changeType: 'Permanent' | 'Temporary' | '';
  temporaryUntil: string;
  proposedImplementationDate: string;
  currentPractice: string;
  proposedChange: string;
  reason: string;
  impacts: Array<{ key: ChangeControlImpactKey; impact: 'Yes' | 'No' | ''; details: string }>;
  identifiedRisks: string;
  riskRating: 'Low' | 'Medium' | 'High' | '';
  riskAssessmentRef: string;
  departmentHeadName: string;
  departmentHeadDate: string;
  qaApproverName: string;
  qaApproverDate: string;
  decision: 'Approved' | 'Rejected' | 'Returned for revision' | '';
  decisionReason: string;
  actions: Array<{ action: string; owner: string; dueDate: string; completed: string }>;
  acceptanceCriteria: string;
  reversalPlan: string;
  checks: Array<{ key: ChangeControlCheckKey; status: 'Done' | 'N/A' | ''; remarks: string }>;
  implementedBy: string;
  actualImplementationDate: string;
  deviations: string;
  reviewDueDate: string;
  actualReviewDate: string;
  reviewResults: string;
  outcome: 'Effective' | 'Ineffective' | 'Further review required' | '';
  followUp: string;
  verifiedBy: string;
  verifiedDate: string;
  qaDecision: 'Closed' | 'Remains open' | '';
  nextReviewDate: string;
  qaName: string;
  qaDecisionDate: string;
};

export type ChangeControlRecord = {
  id: string;
  departmentId: string;
  fileNumber: string;
  documentId: string;
  version: string;
  status: 'draft' | 'completed';
  createdByName: string;
  createdByDesignation: string;
  payload: ChangeControlPayload;
  startedAt: string;
  updatedAt: string;
  completedAt: string | null;
  uploaded: boolean;
};

export type ChangeControlList = { records: ChangeControlRecord[] };

export type ChangeControlLookups = {
  references: Array<{ fileNumber: string; fileName: string }>;
};

export function emptyChangeControlActionRow() {
  return { action: '', owner: '', dueDate: '', completed: '' };
}
