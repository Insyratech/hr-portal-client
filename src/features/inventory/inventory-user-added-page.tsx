'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { DataTable } from '@/components/dashboard/data-table';
import { PageHeader } from '@/components/layout/page-header';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { apiErrorMessage } from '@/lib/api-error';
import { formatIstDateTime } from '@/lib/ist-format';
import { useAppSelector } from '@/store/hooks';
import { PERMISSIONS } from '@/types/permissions';
import { useGetInventoryUserAddedQuery } from '@/store/api/api';
import type { InventoryUserAddedItem, InventoryUserAddedRole } from '@/types/api';

const ROLE_LABELS: Record<InventoryUserAddedRole, string> = {
  master_mix: 'Master mix',
  nfw: 'NFW',
  depc: 'DEPC',
  primer: 'Primer',
  dna: 'DNA',
  kit: 'Kit',
  catalog: 'Catalog item',
  stock_lot: 'Stock lot',
  plastic: 'Pack item',
  storage_guide: 'Storage guide',
};

function matchesSearch(row: InventoryUserAddedItem, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [
    row.catalogItemName,
    row.catalogNumber,
    row.casNumber,
    row.categoryName,
    row.labId,
    row.manufacturerLot,
    row.sizeLabel,
    row.locationName,
    row.employeeName,
    row.employeeCode,
    ROLE_LABELS[row.addedForRole],
  ]
    .join(' ')
    .toLowerCase()
    .includes(q);
}

export function InventoryUserAddedPage() {
  const permissions = useAppSelector((state) => state.permissions.permissions);
  const canManage = permissions.includes(PERMISSIONS.INVENTORY_LOTS_MANAGE);
  const { data, isLoading, isError, error } = useGetInventoryUserAddedQuery(undefined, {
    skip: !canManage,
  });
  const [search, setSearch] = useState('');
  const rows = useMemo(
    () => (data?.data ?? []).filter((row) => matchesSearch(row, search)),
    [data?.data, search],
  );

  if (!canManage) {
    return (
      <div>
        <PageHeader kicker="Inventory" title="Added by user" />
        <p className="mt-2 text-sm text-muted">Items added from a QR form because they were not listed.</p>
        <p className="mt-4 text-sm text-muted">You do not have permission to view user-added items.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader kicker="Inventory" title="Added by user" />
      <p className="text-sm text-muted">Stock added from a QR form when the item was missing from the list.</p>
      <div className="max-w-sm">
        <Label htmlFor="user-added-search">Search</Label>
        <Input
          id="user-added-search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Name, catalogue, lot, or employee"
        />
      </div>
      {isError ? (
        <p className="text-sm text-danger">{apiErrorMessage(error, 'Unable to load user-added items.')}</p>
      ) : (
        <DataTable
          loading={isLoading}
          rows={rows}
          emptyTitle="No user-added items"
          emptyDescription="No items have been added from a QR form yet."
          columns={[
            {
              id: 'item',
              header: 'Item',
              cell: (row) => (
                <div>
                  <p className="font-medium">{row.catalogItemName}</p>
                  <p className="text-xs text-muted">
                    {[row.catalogNumber, row.categoryName, row.catalogCreated ? 'New catalog item' : 'Existing catalog item']
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </div>
              ),
            },
            {
              id: 'identity',
              header: 'Lot / pack',
              cell: (row) => (
                <div>
                  {row.lotId ? (
                    <Link href={`/inventory/lots/${row.lotId}`} className="underline-offset-2 hover:underline">
                      {row.labId}
                    </Link>
                  ) : (
                    <span>{row.labId}</span>
                  )}
                  <p className="text-xs text-muted">
                    {row.manufacturerLot ? `Lot ${row.manufacturerLot}` : row.sizeLabel || '—'}
                  </p>
                </div>
              ),
            },
            {
              id: 'qty',
              header: 'Remaining',
              cell: (row) => `${row.remainingQty} ${row.unit}`,
            },
            {
              id: 'where',
              header: 'Added from',
              cell: (row) => ROLE_LABELS[row.addedForRole],
            },
            {
              id: 'location',
              header: 'Location',
              cell: (row) => row.locationName || '—',
            },
            {
              id: 'who',
              header: 'Added by',
              cell: (row) => (
                <div>
                  <p>{row.employeeName || '—'}</p>
                  <p className="text-xs text-muted">{formatIstDateTime(row.createdAt)}</p>
                </div>
              ),
            },
          ]}
        />
      )}
    </div>
  );
}
