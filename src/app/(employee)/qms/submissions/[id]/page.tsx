'use client';

import { useParams } from 'next/navigation';
import { QmsSubmissionDetailPage } from '@/features/qms/qms-submission-detail-page';

export default function Page() {
  const params = useParams<{ id: string }>();
  return <QmsSubmissionDetailPage id={params.id} />;
}
