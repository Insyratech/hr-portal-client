'use client';

import { Suspense } from 'react';
import { QmsNewSubmissionPage } from '@/features/qms/qms-new-submission-page';

export default function Page() {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Loading submission form…</p>}>
      <QmsNewSubmissionPage />
    </Suspense>
  );
}
