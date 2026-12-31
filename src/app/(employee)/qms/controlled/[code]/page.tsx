'use client';

import { useParams } from 'next/navigation';
import { QmsControlledDocumentPage } from '@/features/qms/qms-controlled-document-page';

export default function Page() {
  const params = useParams<{ code: string }>();
  return <QmsControlledDocumentPage code={params.code} />;
}
