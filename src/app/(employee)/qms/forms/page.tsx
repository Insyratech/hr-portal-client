'use client';

import { Suspense } from 'react';
import { QmsFormsPage } from '@/features/qms/qms-forms-page';

export default function Page() {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Loading forms…</p>}>
      <QmsFormsPage />
    </Suspense>
  );
}
