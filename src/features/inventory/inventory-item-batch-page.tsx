'use client';

import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { DataTable, type DataTableColumn } from '@/components/dashboard/data-table';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { displayManufacturerLot } from '@/features/inventory/inventory-lot-display';
import { inventoryItemPath } from '@/features/inventory/inventory-item-lot-path';
import { apiErrorMessage } from '@/lib/api-error';
import { useAppSelector } from '@/store/hooks';
import { PERMISSIONS } from '@/types/permissions';
import { useGetInventoryItemLotBatchQuery } from '@/store/api/api';
import type { InventoryItemLotBottle } from '@/types/api';

export function InventoryItemBatchPage() {
  const params = useParams<{ catalogItemId: string }>();
  const searchParams = useSearchParams();
  const catalogItemId = params.catalogItemId;
  const manufacturerLot = searchParams.get('lot') ?? '';
  const permissions = useAppSelector((state) => state.permissions.permissions);
  const canManage = permissions.includes(PERMISSIONS.INVENTORY_LOTS_MANAGE);
  const { data, error, isLoading, isError } = useGetInventoryItemLotBatchQuery(
    { catalogItemId, lot: manufacturerLot },
    {
      skip: !canManage || !catalogItemId || !manufacturerLot,
      refetchOnMountOrArgChange: true,
    },
  );
  const batch = data?.data;

  if (!canManage) {
    return (
      <>
        <PageHeader kicker="Inventory" title="Lot" />
        <p className="text-sm text-muted">You need lots manage permission.</p>
      </>
    );
  }

  const columns: DataTableColumn<InventoryItemLotBottle>[] = [
    {
      id: 'vial',
      header: 'Vial',
      cell: (row) => (
        <Link href={`/inventory/lots/${row.id}`} className="underline-offset-2 hover:underline">
          {row.lotSeq ? `Vial ${row.lotSeq}` : 'Bottle'}
        </Link>
      ),
    },
    { id: 'sampleId', header: 'Sample', cell: (row) => row.sampleId || '—' },
    { id: 'labId', header: 'Bottle Lab ID', cell: (row) => row.labId || '—' },
    {
      id: 'remaining',
      header: 'Remaining',
      cell: (row) =>
        row.volumeRecorded === false ? 'Volume not recorded' : `${row.remainingQty} ${row.unit}`,
    },
    {
      id: 'received',
      header: 'Received',
      cell: (row) =>
        row.volumeRecorded === false ? 'Volume not recorded' : `${row.receivedQty} ${row.unit}`,
    },
    { id: 'notes', header: 'Notes', cell: (row) => row.notes || '—' },
    { id: 'location', header: 'Location', cell: (row) => row.locationName || '—' },
    { id: 'status', header: 'Status', cell: (row) => row.status },
    {
      id: 'actions',
      header: '',
      cell: (row) => (
        <div className="flex justify-end">
          <Button asChild variant="outline" size="sm">
            <Link href={`/inventory/lots/${row.id}`}>View</Link>
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        kicker="Inventory"
        title={
          batch
            ? `${batch.catalogItemName} · ${displayManufacturerLot(batch.manufacturerLot)}`
            : 'Lot'
        }
        actions={
          <div className="flex flex-wrap gap-2">
            {batch?.masterMixLotId ? (
              <Button asChild variant="outline">
                <Link href={`/inventory/master-mix/${batch.masterMixLotId}`}>Allot vials</Link>
              </Button>
            ) : null}
            <Button asChild variant="outline">
              <Link href={inventoryItemPath(catalogItemId)}>Back to item</Link>
            </Button>
          </div>
        }
      />
      {!manufacturerLot ? <p className="mb-4 text-sm">Choose a lot from the item page.</p> : null}
      {isError ? (
        <p className="mb-4 text-sm">{apiErrorMessage(error, 'Unable to load this lot.')}</p>
      ) : null}
      {isLoading ? <p className="text-sm text-muted">Loading…</p> : null}
      {batch ? (
        <div className="space-y-6">
          <p className="max-w-2xl text-sm text-muted">
            Each row is one bottle in this lot. Open a bottle to review its ledger or edit details.
            Old bottle Lab IDs still open the same bottle.
          </p>
          <dl className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <dt className="text-muted">Item Lab ID</dt>
              <dd>{batch.itemLabId}</dd>
            </div>
            <div>
              <dt className="text-muted">Lot / batch</dt>
              <dd>{displayManufacturerLot(batch.manufacturerLot)}</dd>
            </div>
            <div>
              <dt className="text-muted">Quantity</dt>
              <dd>{batch.bottleCount}</dd>
            </div>
            <div>
              <dt className="text-muted">Remaining / total</dt>
              <dd>{batch.volumeLabel || '—'}</dd>
            </div>
          </dl>
          <DataTable
            columns={columns}
            rows={batch.bottles}
            loading={false}
            emptyTitle="No bottles in this lot"
            emptyDescription="Receive bottles for this lot to see them here."
          />
        </div>
      ) : null}
    </>
  );
}
