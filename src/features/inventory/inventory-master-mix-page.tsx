'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { DataTable, type DataTableColumn } from '@/components/dashboard/data-table';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { displayManufacturerLot } from '@/features/inventory/inventory-lot-display';
import { useAppSelector } from '@/store/hooks';
import { PERMISSIONS } from '@/types/permissions';
import { useGetInventoryMasterMixLotsQuery } from '@/store/api/api';
import type { InventoryMasterMixLot } from '@/types/api';

export function InventoryMasterMixPage() {
  const permissions = useAppSelector((state) => state.permissions.permissions);
  const canManage = permissions.includes(PERMISSIONS.INVENTORY_LOTS_MANAGE);
  const { data, isLoading, isFetching, isError, refetch } = useGetInventoryMasterMixLotsQuery(
    undefined,
    {
      skip: !canManage,
      refetchOnMountOrArgChange: true,
    },
  );
  const [search, setSearch] = useState('');
  const rows = data?.data ?? [];
  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return rows;
    return rows.filter((row) =>
      [
        row.labId,
        row.catalogItemName,
        row.brandName,
        row.catalogNumber,
        displayManufacturerLot(row.manufacturerLot),
        ...row.vialLabIds,
      ]
        .join(' ')
        .toLowerCase()
        .includes(query),
    );
  }, [rows, search]);

  if (!canManage) {
    return (
      <>
        <PageHeader kicker="Inventory" title="Master mix" />
        <p className="text-sm text-muted">You need lots manage permission.</p>
      </>
    );
  }

  const columns: DataTableColumn<InventoryMasterMixLot>[] = [
    {
      id: 'labId',
      header: 'Lab ID',
      cell: (row) => (
        <Link
          href={`/inventory/master-mix/${row.id}`}
          className="underline-offset-2 hover:underline"
        >
          {row.labId}
        </Link>
      ),
    },
    {
      id: 'lot',
      header: 'Lot / batch',
      cell: (row) => displayManufacturerLot(row.manufacturerLot),
    },
    { id: 'item', header: 'Item', cell: (row) => row.catalogItemName },
    { id: 'brand', header: 'Brand', cell: (row) => row.brandName || '—' },
    { id: 'catalog', header: 'Catalogue no.', cell: (row) => row.catalogNumber || '—' },
    {
      id: 'freezer',
      header: 'Freezer vials',
      cell: (row) => String(row.freezerVialCount),
    },
    {
      id: 'allotted',
      header: 'Allotted vials',
      cell: (row) => String(row.allottedVialCount),
    },
    {
      id: 'actions',
      header: '',
      cell: (row) => (
        <div className="flex justify-end">
          <Button asChild variant="outline" size="sm">
            <Link href={`/inventory/master-mix/${row.id}`}>View</Link>
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        kicker="Inventory"
        title="Master mix"
        actions={
          <Button
            type="button"
            variant="outline"
            onClick={() => void refetch()}
            disabled={isFetching}
          >
            {isFetching ? 'Refreshing…' : 'Refresh'}
          </Button>
        }
      />
      <p className="mb-6 max-w-2xl text-sm text-muted">
        Each row is one master mix lot. Freezer vials are the unallotted vials still available to
        give out. Open a lot to see each vial, who holds it, and the volume left.
      </p>
      {isError ? <p className="mb-4 text-sm">Unable to load master mix lots.</p> : null}
      <div className="mb-4 w-full max-w-md space-y-2">
        <Label htmlFor="master-mix-search">Search master mix</Label>
        <Input
          id="master-mix-search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Lab ID, item, lot…"
          autoComplete="off"
        />
        <p className="text-xs text-muted">
          Showing {filtered.length} of {rows.length} lot{rows.length === 1 ? '' : 's'}.
        </p>
      </div>
      <DataTable
        columns={columns}
        rows={filtered}
        loading={isLoading}
        emptyTitle={search.trim() ? 'No matching master mix lots' : 'No master mix lots yet'}
        emptyDescription={
          search.trim()
            ? 'Try a different Lab ID, item, or lot number.'
            : 'Receive a master mix to see the lot and freezer vial count here.'
        }
      />
    </>
  );
}
