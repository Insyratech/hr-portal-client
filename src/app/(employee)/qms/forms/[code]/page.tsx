'use client';

import { useParams } from 'next/navigation';
import { QmsFormIssuePage } from '@/features/qms/qms-form-issue-page';

export default function Page() {
  const params = useParams<{ code: string }>();
  return <QmsFormIssuePage code={params.code} />;
}
