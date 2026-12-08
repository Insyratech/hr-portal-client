import type { QmsSubmissionStatus } from '@/types/api';

export const QMS_SUBMISSION_STATUS_OPTIONS: readonly {
  value: '' | QmsSubmissionStatus;
  label: string;
}[] = [
  { value: '', label: 'All statuses' },
  { value: 'UPLOADED', label: 'Uploaded' },
  { value: 'UNDER_REVIEW', label: 'Under review' },
  { value: 'APPROVED', label: 'Approved' },
  { value: 'REJECTED', label: 'Rejected' },
  // Legacy filter value; new submits go straight to UNDER_REVIEW.
  { value: 'SUBMITTED', label: 'Submitted (legacy)' },
];

export function formatQmsSubmissionStatus(status: QmsSubmissionStatus | string): string {
  switch (status) {
    case 'UPLOADED':
      return 'Uploaded';
    case 'SUBMITTED':
      return 'Under review';
    case 'UNDER_REVIEW':
      return 'Under review';
    case 'APPROVED':
      return 'Approved';
    case 'REJECTED':
      return 'Rejected';
    default:
      return status;
  }
}
