'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { DataTable, type DataTableColumn } from '@/components/dashboard/data-table';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { displayManufacturerLot } from '@/features/inventory/inventory-lot-display';
import { inventoryItemLotPath } from '@/features/inventory/inventory-item-lot-path';
import { apiErrorMessage } from '@/lib/api-error';
import { useAppSelector } from '@/store/hooks';
import { PERMISSIONS } from '@/types/permissions';
import { useGetInventoryItemLotQuery } from '@/store/api/api';
import type { InventoryItemLotBatch } from '@/types/api';

export function InventoryItemLotDetailPage() {
  const params = useParams<{ catalogItemId: string }>();
  const catalogItemId = params.catalogItemId;
  const permissions = useAppSelector((state) => state.permissions.permissions);
  const canManage = permissions.includes(PERMISSIONS.INVENTORY_LOTS_MANAGE);
  const { data, error, isLoading, isError } = useGetInventoryItemLotQuery(catalogItemId, {
    skip: !canManage || !catalogItemId,
    refetchOnMountOrArgChange: true,
  });
  const item = data?.data;

  if (!canManage) {
    return (
      <>
        <PageHeader kicker="Inventory" title="Item" />
        <p className="text-sm text-muted">You need lots manage permission.</p>
      </>
    );
  }

  const columns: DataTableColumn<InventoryItemLotBatch>[] = [
    {
      id: 'lot',
      header: 'Lot / batch',
      cell: (row) => (
        <Link
          href={inventoryItemLotPath(catalogItemId, row.manufacturerLot)}
          className="underline-offset-2 hover:underline"
        >
          {displayManufacturerLot(row.manufacturerLot)}
        </Link>
      ),
    },
    { id: 'quantity', header: 'Quantity', cell: (row) => String(row.bottleCount) },
    { id: 'volume', header: 'Remaining / total', cell: (row) => row.volumeLabel || '—' },
    { id: 'status', header: 'Status', cell: (row) => row.status },
    {
      id: 'actions',
      header: '',
      cell: (row) => (
        <div className="flex justify-end gap-2">
          {row.masterMixLotId ? (
            <Button asChild variant="outline" size="sm">
              <Link href={`/inventory/master-mix/${row.masterMixLotId}`}>Allot vials</Link>
            </Button>
          ) : null}
          <Button asChild variant="outline" size="sm">
            <Link href={inventoryItemLotPath(catalogItemId, row.manufacturerLot)}>View</Link>
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        kicker="Inventory"
        title={item ? `${item.catalogItemName} · ${item.labId}` : 'Item'}
        actions={
          <Button asChild variant="outline">
            <Link href="/inventory/lots">Back to lots</Link>
          </Button>
        }
      />
      {isError ? (
        <p className="mb-4 text-sm">{apiErrorMessage(error, 'Unable to load this item.')}</p>
      ) : null}
      {isLoading ? <p className="text-sm text-muted">Loading…</p> : null}
      {item ? (
        <div className="space-y-6">
          <p className="max-w-2xl text-sm text-muted">
            This item uses one Lab ID. Each row is one manufacturer lot. Open a lot to see every
            bottle and the volume left on it.
          </p>
          <dl className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <dt className="text-muted">Lab ID</dt>
              <dd>{item.labId}</dd>
            </div>
            <div>
              <dt className="text-muted">Quantity</dt>
              <dd>{item.bottleCount}</dd>
            </div>
            <div>
              <dt className="text-muted">Remaining / total</dt>
              <dd>{item.volumeLabel || '—'}</dd>
            </div>
            <div>
              <dt className="text-muted">Location</dt>
              <dd>{item.locationName}</dd>
            </div>
            <div>
              <dt className="text-muted">Catalogue no.</dt>
              <dd>{item.catalogNumber || '—'}</dd>
            </div>
            <div>
              <dt className="text-muted">Brand</dt>
              <dd>{item.brandName || '—'}</dd>
            </div>
            <div>
              <dt className="text-muted">CAS</dt>
              <dd>{item.casNumber || '—'}</dd>
            </div>
            <div>
              <dt className="text-muted">Category</dt>
              <dd>{item.categoryName || '—'}</dd>
            </div>
          </dl>
          <DataTable
            columns={columns}
            rows={item.batches.map((batch) => ({ ...batch, id: batch.manufacturerLot }))}
            loading={false}
            emptyTitle="No lots for this item"
            emptyDescription="Receive stock for this item to see manufacturer lots here."
          />
        </div>
      ) : null}
    </>
  );
}
