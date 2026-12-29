'use client';

import { useParams } from 'next/navigation';
import { AttendanceImportReview } from '@/features/attendance/attendance-import-review';

export default function Page() {
  const params = useParams<{ id: string }>();
  return (
    <AttendanceImportReview
      importId={params.id}
      listHref="/hr/attendance"
      canManage={false}
      publishedOnly
      workReportHref="/hr/monthly-report"
    />
  );
}
