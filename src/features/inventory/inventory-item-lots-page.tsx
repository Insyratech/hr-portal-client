'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { DataTable, type DataTableColumn } from '@/components/dashboard/data-table';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SELECT_CLASS } from '@/features/inventory/inventory-constants';
import { inventoryItemPath } from '@/features/inventory/inventory-item-lot-path';
import { apiErrorMessage } from '@/lib/api-error';
import { useAppSelector } from '@/store/hooks';
import { PERMISSIONS } from '@/types/permissions';
import { useGetInventoryItemLotsQuery } from '@/store/api/api';
import type { InventoryItemLotSummary } from '@/types/api';

function uniqueFilterOptions(
  rows: InventoryItemLotSummary[],
  idOf: (row: InventoryItemLotSummary) => string,
  nameOf: (row: InventoryItemLotSummary) => string,
): Array<{ id: string; name: string }> {
  const options = new Map<string, string>();
  for (const row of rows) {
    const id = idOf(row);
    const name = nameOf(row).trim();
    if (id && name) options.set(id, name);
  }
  return [...options.entries()]
    .map(([id, name]) => ({ id, name }))
    .sort((left, right) => left.name.localeCompare(right.name));
}

function matchesItemSearch(row: InventoryItemLotSummary, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const haystack = [
    row.labId,
    row.catalogItemName,
    row.brandName,
    row.catalogNumber,
    row.casNumber,
    row.categoryName,
    row.locationName,
    row.status,
    ...row.locations.map((location) => location.name),
    ...row.bottleLabIds,
    ...(row.sampleIds ?? []),
    ...row.manufacturerLots,
  ]
    .join(' ')
    .toLowerCase();
  return haystack.includes(q);
}

export function InventoryItemLotsPage() {
  const permissions = useAppSelector((state) => state.permissions.permissions);
  const canManage = permissions.includes(PERMISSIONS.INVENTORY_LOTS_MANAGE);
  const { data, error, isLoading, isFetching, isError, refetch } = useGetInventoryItemLotsQuery(
    undefined,
    {
      skip: !canManage,
      refetchOnMountOrArgChange: true,
    },
  );
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [locationFilter, setLocationFilter] = useState('all');
  const rows = data?.data ?? [];

  useEffect(() => {
    if (!canManage) return;
    const refresh = () => {
      if (document.visibilityState === 'visible') void refetch();
    };
    window.addEventListener('focus', refresh);
    return () => window.removeEventListener('focus', refresh);
  }, [canManage, refetch]);

  const categoryOptions = useMemo(
    () =>
      uniqueFilterOptions(
        rows,
        (row) => row.categoryId,
        (row) => row.categoryName,
      ),
    [rows],
  );
  const locationOptions = useMemo(() => {
    const options = new Map<string, string>();
    for (const row of rows) {
      for (const location of row.locations) {
        if (location.id && location.name) options.set(location.id, location.name);
      }
    }
    return [...options.entries()]
      .map(([id, name]) => ({ id, name }))
      .sort((left, right) => left.name.localeCompare(right.name));
  }, [rows]);

  const filteredRows = useMemo(
    () =>
      rows.filter((row) => {
        if (categoryFilter !== 'all' && row.categoryId !== categoryFilter) return false;
        if (
          locationFilter !== 'all' &&
          !row.locations.some((location) => location.id === locationFilter)
        ) {
          return false;
        }
        return matchesItemSearch(row, search);
      }),
    [categoryFilter, locationFilter, rows, search],
  );

  if (!canManage) {
    return (
      <>
        <PageHeader kicker="Inventory" title="Lots" />
        <p className="text-sm text-muted">You need lots manage permission.</p>
      </>
    );
  }

  const hasFilters =
    Boolean(search.trim()) || categoryFilter !== 'all' || locationFilter !== 'all';
  const columns: DataTableColumn<InventoryItemLotSummary>[] = [
    {
      id: 'labId',
      header: 'Lab ID',
      cell: (row) => (
        <Link
          href={inventoryItemPath(row.catalogItemId)}
          className="underline-offset-2 hover:underline"
        >
          {row.labId}
        </Link>
      ),
    },
    { id: 'item', header: 'Item', cell: (row) => row.catalogItemName },
    {
      id: 'catalogNumber',
      header: 'Catalogue no.',
      cell: (row) => row.catalogNumber || '—',
    },
    { id: 'brand', header: 'Brand', cell: (row) => row.brandName || '—' },
    { id: 'cas', header: 'CAS', cell: (row) => row.casNumber || '—' },
    { id: 'category', header: 'Category', cell: (row) => row.categoryName },
    {
      id: 'quantity',
      header: 'Quantity',
      cell: (row) => String(row.bottleCount),
    },
    { id: 'lots', header: 'Lots', cell: (row) => String(row.lotCount) },
    { id: 'volume', header: 'Remaining / total', cell: (row) => row.volumeLabel || '—' },
    { id: 'location', header: 'Location', cell: (row) => row.locationName },
    { id: 'status', header: 'Status', cell: (row) => row.status },
    {
      id: 'actions',
      header: '',
      cell: (row) => (
        <div className="flex justify-end">
          <Button asChild variant="outline" size="sm">
            <Link href={inventoryItemPath(row.catalogItemId)}>View</Link>
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        kicker="Inventory"
        title="Lots"
        actions={
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => void refetch()}
              disabled={isFetching}
            >
              {isFetching ? 'Refreshing…' : 'Refresh'}
            </Button>
            <Button asChild variant="outline">
              <Link href="/inventory/dna-samples">DNA samples</Link>
            </Button>
            <Button asChild>
              <Link href="/inventory/receive">Receive</Link>
            </Button>
          </div>
        }
      />
      <p className="mb-6 max-w-2xl text-sm text-muted">
        Each row is one item with one Lab ID. Open an item to see every manufacturer lot, the
        quantity, and the remaining and total volume. Open a lot to see each bottle and its
        remaining volume.
      </p>
      {isError ? (
        <p className="mb-4 text-sm">{apiErrorMessage(error, 'Unable to load items.')}</p>
      ) : null}

      <div className="mb-4 flex flex-wrap items-start gap-4">
        <div className="w-full max-w-md space-y-2">
          <Label htmlFor="item-lots-search">Search items</Label>
          <Input
            id="item-lots-search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Lab ID, item, sample ID, bottle Lab ID, lot…"
            autoComplete="off"
          />
          <p className="text-xs text-muted">
            Showing {filteredRows.length} of {rows.length}
            {hasFilters ? ' matching' : ''} item
            {rows.length === 1 ? '' : 's'}.
          </p>
        </div>
        <div className="w-full space-y-2 sm:w-56">
          <Label htmlFor="item-lots-category">Category</Label>
          <select
            id="item-lots-category"
            className={SELECT_CLASS}
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
          >
            <option value="all">All categories</option>
            {categoryOptions.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </div>
        <div className="w-full space-y-2 sm:w-64">
          <Label htmlFor="item-lots-location">Location</Label>
          <select
            id="item-lots-location"
            className={SELECT_CLASS}
            value={locationFilter}
            onChange={(event) => setLocationFilter(event.target.value)}
          >
            <option value="all">All locations</option>
            {locationOptions.map((location) => (
              <option key={location.id} value={location.id}>
                {location.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <DataTable
        columns={columns}
        rows={filteredRows.map((row) => ({ ...row, id: row.catalogItemId }))}
        loading={isLoading}
        emptyTitle={hasFilters ? 'No matching items' : 'No items yet'}
        emptyDescription={
          hasFilters
            ? 'Try a different search term, category, or location.'
            : 'Receive stock via Receive (attaches to a usage area), or create an output lot by scanning a usage area QR and choosing Reagent preparation.'
        }
      />
    </>
  );
}
