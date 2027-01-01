'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { DataTable, type DataTableColumn } from '@/components/dashboard/data-table';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SELECT_CLASS } from '@/features/inventory/inventory-constants';
import { useAppSelector } from '@/store/hooks';
import { PERMISSIONS } from '@/types/permissions';
import { useGetInventoryLotsQuery, useGetInventoryMasterMixLotsQuery } from '@/store/api/api';
import { isMasterMixLotName } from '@/features/inventory/inventory-master-mix';
import { todayInIst } from '@/lib/ist-format';
import {
  displayInternalCode,
  displayManufacturerLot,
} from '@/features/inventory/inventory-lot-display';
import type { InventoryLot, InventoryLotStatus } from '@/types/api';

type KitStatus = InventoryLotStatus | 'expired';

const KIT_STATUSES: readonly KitStatus[] = ['active', 'expired', 'depleted', 'void'];

function isKit(row: Pick<InventoryLot, 'categoryCode' | 'categoryName'>): boolean {
  const code = row.categoryCode.trim().toUpperCase();
  const name = row.categoryName.trim().toLowerCase();
  return code === 'KITS' || code === 'KIT' || name === 'kits' || name === 'kit';
}

function isGlassware(row: Pick<InventoryLot, 'categoryCode' | 'categoryName'>): boolean {
  return (
    row.categoryCode.trim().toUpperCase() === 'GLASSWARE' ||
    row.categoryName.trim().toLowerCase() === 'glassware'
  );
}

function kitStatus(row: InventoryLot, today: string): KitStatus {
  if (row.status === 'active' && row.expiryDate && row.expiryDate.slice(0, 10) < today) {
    return 'expired';
  }
  return row.status;
}

function uniqueFilterOptions(
  rows: InventoryLot[],
  idOf: (row: InventoryLot) => string,
  nameOf: (row: InventoryLot) => string,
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

function matchesLotSearch(row: InventoryLot, query: string, status: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const haystack = [
    row.lotCode,
    row.labId,
    displayManufacturerLot(row.manufacturerLot),
    row.internalCode,
    row.lotSeq,
    row.legacyLotCode,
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
    status,
    row.notes,
  ]
    .join(' ')
    .toLowerCase();
  return haystack.includes(q);
}

export function InventoryKitsPage() {
  return <InventoryLotsPage scope="kits" />;
}

export function InventoryGlasswarePage() {
  return <InventoryLotsPage scope="glassware" />;
}

export function InventoryLotsPage({
  scope = 'lots',
}: { scope?: 'lots' | 'kits' | 'glassware' } = {}) {
  const kitsOnly = scope === 'kits';
  const glasswareOnly = scope === 'glassware';
  const permissions = useAppSelector((state) => state.permissions.permissions);
  const canManage = permissions.includes(PERMISSIONS.INVENTORY_LOTS_MANAGE);
  const { data, isLoading, isFetching, isError, refetch } = useGetInventoryLotsQuery(undefined, {
    skip: !canManage,
    refetchOnMountOrArgChange: true,
  });
  const masterMixQuery = useGetInventoryMasterMixLotsQuery(undefined, {
    skip: !canManage || scope !== 'lots',
    refetchOnMountOrArgChange: true,
  });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<KitStatus | 'all'>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [locationFilter, setLocationFilter] = useState('all');
  const title = kitsOnly ? 'Kits' : glasswareOnly ? 'Glassware' : 'Lots';
  const noun = kitsOnly ? 'kit' : glasswareOnly ? 'glassware item' : 'lot';
  const today = todayInIst();

  useEffect(() => {
    if (!canManage) return;
    const refresh = () => {
      if (document.visibilityState === 'visible') void refetch();
    };
    window.addEventListener('focus', refresh);
    return () => window.removeEventListener('focus', refresh);
  }, [canManage, refetch]);

  const allRows = useMemo(() => {
    const rows = data?.data ?? [];
    if (kitsOnly) return rows.filter(isKit);
    if (glasswareOnly) return rows.filter(isGlassware);
    const masterLots = masterMixQuery.data?.data ?? [];
    const masterById = new Map(masterLots.map((lot) => [lot.id, lot]));
    const grouped = new Map<string, InventoryLot>();
    const visible: InventoryLot[] = [];
    for (const row of rows) {
      if (!row.masterMixLotId || !isMasterMixLotName(row.catalogItemName)) {
        visible.push(row);
        continue;
      }
      if (grouped.has(row.masterMixLotId)) continue;
      const master = masterById.get(row.masterMixLotId);
      grouped.set(row.masterMixLotId, {
        ...row,
        id: row.masterMixLotId,
        labId: master?.labId || row.labId,
        lotCode: master?.labId || row.lotCode,
        lotSeq: 0,
        remainingQty: master?.freezerVialCount ?? 0,
        receivedQty: master?.vialCount ?? 0,
        unit: 'vials in freezer',
        locationId: '',
        locationName: 'Freezer / refrigerator',
        notes: [row.notes, master?.labId, ...(master?.vialLabIds ?? [row.labId])]
          .filter(Boolean)
          .join(' '),
      });
    }
    return [...grouped.values(), ...visible];
  }, [data, glasswareOnly, kitsOnly, masterMixQuery.data]);

  const categoryOptions = useMemo(
    () =>
      uniqueFilterOptions(
        allRows,
        (row) => row.categoryId,
        (row) => row.categoryName,
      ),
    [allRows],
  );
  const locationOptions = useMemo(
    () =>
      uniqueFilterOptions(
        allRows,
        (row) => row.locationId,
        (row) => row.locationName,
      ),
    [allRows],
  );

  const filteredRows = useMemo(
    () =>
      allRows.filter((row) => {
        const status = kitsOnly ? kitStatus(row, today) : row.status;
        if (kitsOnly && statusFilter !== 'all' && status !== statusFilter) return false;
        if (
          !kitsOnly &&
          !glasswareOnly &&
          categoryFilter !== 'all' &&
          row.categoryId !== categoryFilter
        ) {
          return false;
        }
        if (locationFilter !== 'all' && !row.masterMixLotId && row.locationId !== locationFilter) return false;
        return matchesLotSearch(row, search, status);
      }),
    [allRows, categoryFilter, glasswareOnly, kitsOnly, locationFilter, search, statusFilter, today],
  );

  if (!canManage) {
    return (
      <>
        <PageHeader kicker="Inventory" title={title} />
        <p className="text-sm text-muted">You need lots manage permission.</p>
      </>
    );
  }

  const hasFilters =
    Boolean(search.trim()) ||
    locationFilter !== 'all' ||
    (kitsOnly && statusFilter !== 'all') ||
    (!kitsOnly && !glasswareOnly && categoryFilter !== 'all');
  const columns: DataTableColumn<InventoryLot>[] = [
    {
      id: 'lot',
      header: 'Lab ID',
      cell: (row) => (
        <Link
          href={
            row.masterMixLotId
              ? `/inventory/master-mix/${row.masterMixLotId}`
              : `/inventory/lots/${row.id}`
          }
          className="underline-offset-2 hover:underline"
        >
          {row.labId || row.lotCode}
        </Link>
      ),
    },
    {
      id: 'manufacturerLot',
      header: 'Lot / batch',
      cell: (row) => displayManufacturerLot(row.manufacturerLot),
    },
    {
      id: 'internalCode',
      header: 'Internal code',
      cell: (row) => displayInternalCode(row.internalCode),
    },
    {
      id: 'lotSeq',
      header: 'Vial',
      cell: (row) => (row.masterMixLotId ? '—' : row.lotSeq ? String(row.lotSeq) : '—'),
    },
    {
      id: 'item',
      header: kitsOnly ? 'Kit' : glasswareOnly ? 'Glassware' : 'Item',
      cell: (row) => row.catalogItemName,
    },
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
    ...(kitsOnly
      ? []
      : [
          {
            id: 'casNumber',
            header: 'CAS',
            cell: (row: InventoryLot) => row.casNumber?.trim() || '—',
          },
          {
            id: 'category',
            header: 'Category',
            cell: (row: InventoryLot) => row.categoryName,
          },
          {
            id: 'origin',
            header: 'Origin',
            cell: (row: InventoryLot) => row.origin ?? 'purchase',
          },
        ]),
    { id: 'location', header: 'Location', cell: (row) => row.locationName },
    {
      id: 'stock',
      header: 'Remaining',
      cell: (row) => `${row.remainingQty} / ${row.receivedQty} ${row.unit}`,
    },
    ...(kitsOnly
      ? [
          {
            id: 'expiry',
            header: 'Expiry',
            cell: (row: InventoryLot) => (
              <span className="whitespace-nowrap">{row.expiryDate?.slice(0, 10) || 'N/A'}</span>
            ),
          },
        ]
      : []),
    {
      id: 'status',
      header: 'Status',
      cell: (row) => {
        if (!kitsOnly) return row.status;
        const status = kitStatus(row, today);
        return (
          <span
            className={status === 'expired' ? 'font-medium text-red-500 capitalize' : 'capitalize'}
          >
            {status}
          </span>
        );
      },
    },
    {
      id: 'actions',
      header: '',
      cell: (row) => (
        <div className="flex justify-end">
          <Button asChild variant="outline" size="sm">
            <Link
              href={
                row.masterMixLotId
                  ? `/inventory/master-mix/${row.masterMixLotId}`
                  : `/inventory/lots/${row.id}`
              }
            >
              View
            </Link>
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        kicker="Inventory"
        title={title}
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
            <Button asChild>
              <Link href="/inventory/receive">Receive</Link>
            </Button>
          </div>
        }
      />
      <p className="mb-6 max-w-2xl text-sm text-muted">
        {kitsOnly
          ? 'Each row is one kit. New kits are tracked in reactions. Open a kit to record reactions, component IDs, or documents.'
          : glasswareOnly
            ? 'Each row is one glassware item. Stock stays piece-counted. Open an item to review its ledger or edit details.'
            : 'Each row is one bottle, except master mix, which is one row per lot. Master mix remaining shows vials still in the freezer. Open a master mix lot to allot vials and see the volume left on each employee vial.'}
      </p>
      {isError ? <p className="mb-4 text-sm">Unable to load {noun}s.</p> : null}

      <div className="mb-4 flex flex-wrap items-start gap-4">
        <div className="w-full max-w-md space-y-2">
          <Label htmlFor="lots-search">Search {noun}s</Label>
          <Input
            id="lots-search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={
              kitsOnly
                ? 'Kit, lot, brand, catalogue…'
                : glasswareOnly
                  ? 'Glassware, lot, brand, catalogue…'
                  : 'Lot, item, brand, catalogue, CAS…'
            }
            autoComplete="off"
          />
          <p className="text-xs text-muted">
            Showing {filteredRows.length} of {allRows.length}
            {hasFilters ? ' matching' : ''} {noun}
            {allRows.length === 1 ? '' : 's'}.
          </p>
        </div>
        {!kitsOnly && !glasswareOnly ? (
          <div className="w-full space-y-2 sm:w-56">
            <Label htmlFor="lots-category">Category</Label>
            <select
              id="lots-category"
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
        ) : null}
        <div className="w-full space-y-2 sm:w-64">
          <Label htmlFor="lots-location">Location</Label>
          <select
            id="lots-location"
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
        {kitsOnly ? (
          <div className="w-full space-y-2 sm:w-48">
            <Label htmlFor="kits-status">Status</Label>
            <select
              id="kits-status"
              className={SELECT_CLASS}
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as KitStatus | 'all')}
            >
              <option value="all">All statuses</option>
              {KIT_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </option>
              ))}
            </select>
          </div>
        ) : null}
      </div>

      <DataTable
        columns={columns}
        rows={filteredRows}
        loading={isLoading || masterMixQuery.isLoading}
        emptyTitle={hasFilters ? `No matching ${noun}s` : `No ${noun}s yet`}
        emptyDescription={
          hasFilters
            ? kitsOnly
              ? 'Try a different search term, status, or location.'
              : glasswareOnly
                ? 'Try a different search term or location.'
                : 'Try a different search term, category, or location.'
            : kitsOnly
              ? 'Receive an item from the Kits category to see it here.'
              : glasswareOnly
                ? 'Receive an item from the Glassware category to see it here.'
                : 'Receive stock via Receive (attaches to a usage area), or create an output lot by scanning a usage area QR and choosing Reagent preparation.'
        }
      />
    </>
  );
}
