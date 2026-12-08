'use client';

import { useParams } from 'next/navigation';
import { QmsDocumentDetailPage } from '@/features/qms/qms-document-detail-page';

export default function Page() {
  const params = useParams<{ id: string }>();
  return <QmsDocumentDetailPage id={params.id} />;
}
