import type {
  AssayQcInstrumentSelection,
  AssayQcLotSelection,
  AssayQcPlasticSelection,
} from './qms-assay-qc-types';

export const EXPERIMENT_PLANNING_CODE = 'EXPERIMENT_PLANNING_SHEET';
export const EXPERIMENT_PLANNING_MAX_MATERIALS = 12;
export const EXPERIMENT_PLANNING_MAX_SAMPLES = 20;

export type ExperimentPlanningSample = {
  variation: string;
  samplePrimerId: string;
  sampleType: string;
  date: string;
  remarks: string;
};

export type ExperimentPlanningPayload = {
  name: string;
  designation: string;
  employeeId: string;
  project: string;
  expNo: string;
  date: string;
  objective: string;
  reagents: AssayQcLotSelection[];
  instruments: AssayQcInstrumentSelection[];
  plastics: AssayQcPlasticSelection[];
  samples: ExperimentPlanningSample[];
  protocol: string;
  result: string;
  evidence: string;
  observation: string;
  performedBy: string;
  verifiedBy: string;
};

export type ExperimentPlanningRecord = {
  id: string;
  departmentId: string;
  fileNumber: string;
  documentId: string;
  version: string;
  status: 'draft' | 'completed';
  createdByName: string;
  createdByDesignation: string;
  payload: ExperimentPlanningPayload;
  startedAt: string;
  updatedAt: string;
  completedAt: string | null;
  uploaded: boolean;
};

export type ExperimentPlanningList = {
  records: ExperimentPlanningRecord[];
};

export type ExperimentPlanningLookups = {
  lots: AssayQcLotSelection[];
  plastics: AssayQcPlasticSelection[];
  instruments: AssayQcInstrumentSelection[];
};

export function emptyExperimentPlanningSample(): ExperimentPlanningSample {
  return { variation: '', samplePrimerId: '', sampleType: '', date: '', remarks: '' };
}
