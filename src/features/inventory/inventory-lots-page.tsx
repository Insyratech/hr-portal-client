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
import { useGetInventoryLotsQuery } from '@/store/api/api';
import type { InventoryLot, InventoryLotStatus } from '@/types/api';

type KitStatus = InventoryLotStatus | 'expired';

const KIT_STATUSES: readonly KitStatus[] = ['active', 'expired', 'depleted', 'void'];

function isKit(row: Pick<InventoryLot, 'categoryCode' | 'categoryName'>): boolean {
  const code = row.categoryCode.trim().toUpperCase();
  const name = row.categoryName.trim().toLowerCase();
  return code === 'KITS' || code === 'KIT' || name === 'kits' || name === 'kit';
}

function kitStatus(row: InventoryLot, today: string): KitStatus {
  if (row.status === 'active' && row.expiryDate && row.expiryDate.slice(0, 10) < today) {
    return 'expired';
  }
  return row.status;
}

function todayInIndia(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date());
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((entry) => entry.type === type)?.value ?? '';
  return `${part('year')}-${part('month')}-${part('day')}`;
}

function matchesLotSearch(row: InventoryLot, query: string, status: string): boolean {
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
    status,
    row.notes,
  ]
    .join(' ')
    .toLowerCase();
  return haystack.includes(q);
}

export function InventoryKitsPage() {
  return <InventoryLotsPage kitsOnly />;
}

export function InventoryLotsPage({ kitsOnly = false }: { kitsOnly?: boolean } = {}) {
  const permissions = useAppSelector((state) => state.permissions.permissions);
  const canManage = permissions.includes(PERMISSIONS.INVENTORY_LOTS_MANAGE);
  const { data, isLoading, isFetching, isError, refetch } = useGetInventoryLotsQuery(undefined, {
    skip: !canManage,
    refetchOnMountOrArgChange: true,
  });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<KitStatus | 'all'>('all');
  const title = kitsOnly ? 'Kits' : 'Lots';
  const noun = kitsOnly ? 'kit' : 'lot';
  const today = todayInIndia();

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
    return kitsOnly ? rows.filter(isKit) : rows;
  }, [data, kitsOnly]);

  const filteredRows = useMemo(
    () =>
      allRows.filter((row) => {
        const status = kitsOnly ? kitStatus(row, today) : row.status;
        if (kitsOnly && statusFilter !== 'all' && status !== statusFilter) return false;
        return matchesLotSearch(row, search, status);
      }),
    [allRows, kitsOnly, search, statusFilter, today],
  );

  if (!canManage) {
    return (
      <>
        <PageHeader kicker="Inventory" title={title} />
        <p className="text-sm text-muted">You need lots manage permission.</p>
      </>
    );
  }

  const hasFilters = Boolean(search.trim()) || (kitsOnly && statusFilter !== 'all');
  const columns: DataTableColumn<InventoryLot>[] = [
    {
      id: 'lot',
      header: 'Lot',
      cell: (row) => (
        <Link href={`/inventory/lots/${row.id}`} className="underline-offset-2 hover:underline">
          {row.lotCode}
        </Link>
      ),
    },
    { id: 'item', header: kitsOnly ? 'Kit' : 'Item', cell: (row) => row.catalogItemName },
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
          <span className={status === 'expired' ? 'font-medium text-red-500 capitalize' : 'capitalize'}>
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
          ? 'Each row is one kit in the Kits category. Open a kit to review its ledger or edit item details.'
          : 'Each row is one bottle. Catalogue number, brand, and CAS identify the product. Remaining is stock still on that bottle, in the lot unit from receive. Open a lot to review the ledger or edit item details.'}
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
              kitsOnly ? 'Kit, lot, brand, catalogue…' : 'Lot, item, brand, catalogue, CAS…'
            }
            autoComplete="off"
          />
          <p className="text-xs text-muted">
            Showing {filteredRows.length} of {allRows.length}
            {hasFilters ? ' matching' : ''} {noun}
            {allRows.length === 1 ? '' : 's'}.
          </p>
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
        loading={isLoading}
        emptyTitle={hasFilters ? `No matching ${noun}s` : `No ${noun}s yet`}
        emptyDescription={
          hasFilters
            ? kitsOnly
              ? 'Try a different search term or status.'
              : 'Try a different search term.'
            : kitsOnly
              ? 'Receive an item from the Kits category to see it here.'
              : 'Receive stock via Receive (attaches to a usage area), or create an output lot by scanning a usage area QR and choosing Reagent preparation.'
        }
      />
    </>
  );
}
