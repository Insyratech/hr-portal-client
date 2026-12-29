'use client';

import { AttendanceImportHub } from '@/features/attendance/attendance-import-hub';

export default function Page() {
  return (
    <AttendanceImportHub
      listHref="/hr/attendance"
      canManage={false}
      publishedOnly
      workReportHref="/hr/monthly-report"
    />
  );
}
