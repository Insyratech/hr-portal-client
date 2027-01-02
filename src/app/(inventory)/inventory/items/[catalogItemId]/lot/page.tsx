'use client';

import { Suspense } from 'react';
import { InventoryItemBatchPage } from '@/features/inventory/inventory-item-batch-page';

export default function Page() {
  return (
    <Suspense fallback={<p className="text-sm text-muted">Loading…</p>}>
      <InventoryItemBatchPage />
    </Suspense>
  );
}
