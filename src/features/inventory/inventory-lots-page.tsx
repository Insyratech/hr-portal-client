'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { DataTable } from '@/components/dashboard/data-table';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAppSelector } from '@/store/hooks';
import { PERMISSIONS } from '@/types/permissions';
import { useGetInventoryLotsQuery } from '@/store/api/api';
import type { InventoryLot } from '@/types/api';

function matchesLotSearch(row: InventoryLot, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const haystack = [
    row.lotCode,
    row.catalogItemName,
    row.brandName,
    row.catalogNumber,
    row.casNumber,
    row.categoryName,
    row.origin ?? 'purchase',
    row.locationName,
    row.supplierName,
    row.centralQrName,
    row.unit,
    row.status,
    row.notes,
  ]
    .join(' ')
    .toLowerCase();
  return haystack.includes(q);
}

export function InventoryLotsPage() {
  const permissions = useAppSelector((state) => state.permissions.permissions);
  const canManage = permissions.includes(PERMISSIONS.INVENTORY_LOTS_MANAGE);
  const { data, isLoading, isError } = useGetInventoryLotsQuery(undefined, { skip: !canManage });
  const [search, setSearch] = useState('');
  const allRows = data?.data ?? [];
  const filteredRows = useMemo(
    () => allRows.filter((row) => matchesLotSearch(row, search)),
    [allRows, search],
  );

  if (!canManage) {
    return (
      <>
        <PageHeader kicker="Inventory" title="Lots" />
        <p className="text-sm text-muted">You need lots manage permission.</p>
      </>
    );
  }

  return (
    <>
      <PageHeader
        kicker="Inventory"
        title="Lots"
        actions={
          <Button asChild>
            <Link href="/inventory/receive">Receive</Link>
          </Button>
        }
      />
      <p className="mb-6 max-w-2xl text-sm text-muted">
        Each row is one bottle. Catalogue number, brand, and CAS identify the product. Remaining is
        stock still on that bottle, in the lot unit from receive. Open a lot to review the ledger or
        edit item details.
      </p>
      {isError ? <p className="mb-4 text-sm">Unable to load lots.</p> : null}

      <div className="mb-4 max-w-md space-y-2">
        <Label htmlFor="lots-search">Search lots</Label>
        <Input
          id="lots-search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Lot, item, brand, catalogue, CAS…"
          autoComplete="off"
        />
        <p className="text-xs text-muted">
          Showing {filteredRows.length} of {allRows.length}
          {search.trim() ? ' matching' : ''} lot{allRows.length === 1 ? '' : 's'}.
        </p>
      </div>

      <DataTable
        columns={[
          {
            id: 'lot',
            header: 'Lot',
            cell: (row) => (
              <Link href={`/inventory/lots/${row.id}`} className="underline-offset-2 hover:underline">
                {row.lotCode}
              </Link>
            ),
          },
          { id: 'item', header: 'Item', cell: (row) => row.catalogItemName },
          {
            id: 'catalogNumber',
            header: 'Catalogue no.',
            cell: (row) => row.catalogNumber?.trim() || '—',
          },
          {
            id: 'brandName',
            header: 'Brand',
            cell: (row) => row.brandName?.trim() || '—',
          },
          {
            id: 'casNumber',
            header: 'CAS',
            cell: (row) => row.casNumber?.trim() || '—',
          },
          { id: 'category', header: 'Category', cell: (row) => row.categoryName },
          {
            id: 'origin',
            header: 'Origin',
            cell: (row) => row.origin ?? 'purchase',
          },
          { id: 'location', header: 'Location', cell: (row) => row.locationName },
          {
            id: 'stock',
            header: 'Remaining',
            cell: (row) => `${row.remainingQty} / ${row.receivedQty} ${row.unit}`,
          },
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
        ]}
        rows={filteredRows}
        loading={isLoading}
        emptyTitle={search.trim() ? 'No matching lots' : 'No lots yet'}
        emptyDescription={
          search.trim()
            ? 'Try a different search term.'
            : 'Receive stock via Receive (attaches to a usage area), or create an output lot by scanning a usage area QR and choosing Reagent preparation.'
        }
      />
    </>
  );
}
