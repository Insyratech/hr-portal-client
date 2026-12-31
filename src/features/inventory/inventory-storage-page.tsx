'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { DataTable, type DataTableColumn } from '@/components/dashboard/data-table';
import { PageHeader } from '@/components/layout/page-header';
import { Meta } from '@/components/layout/meta';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import { DelayedLoadingOverlay } from '@/components/ui/delayed-loading-overlay';
import { formatPlasticUnitLabel } from '@/features/inventory/inventory-constants';
import { displayInternalCode, displayManufacturerLot } from '@/features/inventory/inventory-lot-display';
import { apiErrorMessage } from '@/lib/api-error';
import { useToast } from '@/hooks/use-toast';
import { useAppSelector } from '@/store/hooks';
import { PERMISSIONS } from '@/types/permissions';
import {
  useGetInventoryStorageAreaQuery,
  useTransferInventoryLotInsideLabMutation,
} from '@/store/api/api';
import type {
  InventoryStorageKind,
  InventoryStorageLotRow,
  InventoryStorageMovementRow,
  InventoryStoragePlasticRow,
} from '@/types/api';
import { formatIstDateTime } from '@/lib/ist-format';

const PREVIEW_LIMIT = 5;

const AREA_META: Record<InventoryStorageKind, { title: string; transferHint?: string }> = {
  stock_room: {
    title: 'Stock room',
    transferHint:
      'Transfer chemicals/reagents to Inside lab as whole lots — no unit consumption here.',
  },
  inside_lab: {
    title: 'Inside lab',
  },
  stationery: {
    title: 'Stationery',
  },
};

function normalizeStorageSearch(value: string): string {
  return value.trim().toLowerCase().replaceAll('µ', 'u').replaceAll('μ', 'u');
}

function matchesStorageSearch(
  parts: Array<string | number | null | undefined>,
  query: string,
): boolean {
  const tokens = normalizeStorageSearch(query).split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return true;
  const haystack = parts
    .map((part) => normalizeStorageSearch(String(part ?? '')))
    .filter(Boolean)
    .join(' ');
  return tokens.every((token) => haystack.includes(token));
}

function availabilityIntent(query: string): 'available' | 'unavailable' | null {
  const q = normalizeStorageSearch(query);
  if (q.length < 3) return null;
  if (q === 'in stock' || 'available'.startsWith(q) || 'instock'.startsWith(q.replace(/\s+/g, ''))) {
    return 'available';
  }
  if (
    q === 'out of stock' ||
    'unavailable'.startsWith(q) ||
    'depleted'.startsWith(q) ||
    'empty'.startsWith(q)
  ) {
    return 'unavailable';
  }
  return null;
}

function isAvailable(remaining: number, status?: string): boolean {
  if (status === 'depleted' || status === 'void') return false;
  return remaining > 0;
}

function matchesAvailability(query: string, remaining: number, status?: string): boolean | null {
  const intent = availabilityIntent(query);
  if (!intent) return null;
  const available = isAvailable(remaining, status);
  return intent === 'available' ? available : !available;
}

function matchesLotSearch(row: InventoryStorageLotRow, query: string): boolean {
  const availability = matchesAvailability(query, row.remainingQty, row.status);
  if (availability !== null) return availability;
  const unitLabel = formatPlasticUnitLabel(row.unit);
  return matchesStorageSearch(
    [
      row.lotCode,
      row.labId,
      displayManufacturerLot(row.manufacturerLot),
      row.internalCode,
      row.lotSeq,
      row.catalogItemName,
      row.categoryName,
      row.catalogNumber,
      row.remainingQty,
      row.receivedQty,
      row.unit,
      unitLabel,
      `${row.remainingQty} ${unitLabel} left`,
      row.status,
      row.locationName,
      row.purchaseDate,
      row.expiryDate,
    ],
    query,
  );
}

function matchesPlasticSearch(row: InventoryStoragePlasticRow, query: string): boolean {
  const availability = matchesAvailability(query, row.boxesOnHand);
  if (availability !== null) return availability;
  const unitLabel = formatPlasticUnitLabel(row.unit);
  return matchesStorageSearch(
    [
      row.stockCode,
      row.catalogItemName,
      row.categoryName,
      row.manufacturer,
      row.sizeLabel,
      row.boxesOnHand,
      row.boxesReceived,
      row.unit,
      unitLabel,
      `${row.boxesOnHand} ${unitLabel} left`,
      row.locationName,
    ],
    query,
  );
}

function matchesHistorySearch(row: InventoryStorageMovementRow, query: string): boolean {
  return matchesStorageSearch(
    [
      row.createdAt,
      formatIstDateTime(row.createdAt),
      row.movementType,
      row.source,
      row.label,
      row.qty,
      row.unit,
      formatPlasticUnitLabel(row.unit),
      row.employeeName,
      row.notes,
    ],
    query,
  );
}

function RemainingCell({ left, total, unit }: { left: number; total: number; unit: string }) {
  const unitLabel = formatPlasticUnitLabel(unit);
  return (
    <div className="tabular-nums">
      <p className="font-medium">
        {left} {unitLabel} left
      </p>
      <p className="text-xs text-muted">
        of {total} {unitLabel} received
      </p>
    </div>
  );
}

function StoragePreviewTable<T extends { id: string }>({
  title,
  columns,
  rows,
  loading,
  emptyTitle,
  emptyDescription,
}: {
  title: string;
  columns: DataTableColumn<T>[];
  rows: T[];
  loading: boolean;
  emptyTitle: string;
  emptyDescription: string;
}) {
  const [open, setOpen] = useState(false);
  const previewRows = rows.slice(0, PREVIEW_LIMIT);
  const hasMore = rows.length > PREVIEW_LIMIT;

  return (
    <section className="mb-10 last:mb-0">
      <Meta>{title}</Meta>
      <div className="mt-3">
        <DataTable
          columns={columns}
          rows={previewRows}
          loading={loading}
          emptyTitle={emptyTitle}
          emptyDescription={emptyDescription}
        />
      </div>
      {hasMore ? (
        <div className="mt-3 flex items-center justify-between gap-3">
          <p className="text-xs text-muted">
            Showing {PREVIEW_LIMIT} of {rows.length}
          </p>
          <button
            type="button"
            className="text-sm underline-offset-2 hover:underline"
            onClick={() => setOpen(true)}
          >
            Show more
          </button>
        </div>
      ) : null}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] max-w-5xl overflow-y-auto">
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription className="text-muted">
            Full list · {rows.length} item{rows.length === 1 ? '' : 's'}
          </DialogDescription>
          <div className="mt-4">
            <DataTable
              columns={columns}
              rows={rows}
              loading={false}
              emptyTitle={emptyTitle}
              emptyDescription={emptyDescription}
            />
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
}

export function InventoryStoragePage({ kind }: { kind: InventoryStorageKind }) {
  const toast = useToast();
  const permissions = useAppSelector((state) => state.permissions.permissions);
  const canLots = permissions.includes(PERMISSIONS.INVENTORY_LOTS_MANAGE);
  const canPlastic = permissions.includes(PERMISSIONS.INVENTORY_PLASTIC_MANAGE);
  const canView = canLots || canPlastic;
  const meta = AREA_META[kind];
  const [search, setSearch] = useState('');

  const { data, isLoading, isError, refetch } = useGetInventoryStorageAreaQuery(kind, {
    skip: !canView,
  });
  const [transfer, { isLoading: transferring }] = useTransferInventoryLotInsideLabMutation();
  const area = data?.data;
  const searchActive = Boolean(search.trim());

  const filteredLots = useMemo(
    () => (area?.lots ?? []).filter((row) => matchesLotSearch(row, search)),
    [area?.lots, search],
  );
  const filteredPlastic = useMemo(
    () => (area?.plastic ?? []).filter((row) => matchesPlasticSearch(row, search)),
    [area?.plastic, search],
  );
  const filteredHistory = useMemo(
    () => (area?.recentMovements ?? []).filter((row) => matchesHistorySearch(row, search)),
    [area?.recentMovements, search],
  );

  async function onTransfer(lotId: string, lotLabel: string) {
    if (
      !window.confirm(
        `Transfer “${lotLabel}” from Stock room to Inside lab?\n\nQuantity stays the same. Unit consumption happens only after it is in Inside lab.`,
      )
    ) {
      return;
    }
    try {
      const result = await transfer({ id: lotId }).unwrap();
      toast.success(
        `Transferred ${result.data.lot.lotCode} → ${result.data.toArea} (${result.data.lot.remainingQty} ${result.data.lot.unit}).`,
      );
      void refetch();
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to transfer lot.'));
    }
  }

  const lotColumns: DataTableColumn<InventoryStorageLotRow>[] = [
    {
      id: 'lot',
      header: 'Lab ID',
      cell: (row) => (
        <Link href={`/inventory/lots/${row.id}`} className="underline-offset-2 hover:underline">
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
      id: 'vial',
      header: 'Vial',
      cell: (row) => (row.lotSeq ? String(row.lotSeq) : '—'),
    },
    { id: 'item', header: 'Item', cell: (row) => row.catalogItemName },
    { id: 'category', header: 'Category', cell: (row) => row.categoryName || '—' },
    {
      id: 'left',
      header: 'Left',
      cell: (row) => (
        <RemainingCell left={row.remainingQty} total={row.receivedQty} unit={row.unit} />
      ),
    },
    { id: 'shelf', header: 'Shelf', cell: (row) => row.locationName || '—' },
    { id: 'status', header: 'Status', cell: (row) => row.status },
    {
      id: 'actions',
      header: '',
      cell: (row) =>
        row.canTransferToInsideLab ? (
          <div className="flex justify-end">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={transferring}
              onClick={() => void onTransfer(row.id, `${row.catalogItemName} · ${row.lotCode}`)}
            >
              Transfer to Inside lab
            </Button>
          </div>
        ) : null,
    },
  ];

  const plasticColumns: DataTableColumn<InventoryStoragePlasticRow>[] = [
    {
      id: 'stock',
      header: 'Stock',
      cell: (row) => (
        <Link href={`/inventory/plastic/${row.id}`} className="underline-offset-2 hover:underline">
          {row.stockCode}
        </Link>
      ),
    },
    { id: 'item', header: 'Item', cell: (row) => row.catalogItemName },
    { id: 'size', header: 'Size', cell: (row) => row.sizeLabel || '—' },
    {
      id: 'left',
      header: 'Left',
      cell: (row) => (
        <RemainingCell left={row.boxesOnHand} total={row.boxesReceived} unit={row.unit} />
      ),
    },
    { id: 'shelf', header: 'Shelf', cell: (row) => row.locationName || '—' },
  ];

  const historyColumns: DataTableColumn<InventoryStorageMovementRow>[] = [
    {
      id: 'when',
      header: 'When',
      cell: (row) => formatIstDateTime(row.createdAt),
    },
    { id: 'type', header: 'Type', cell: (row) => row.movementType },
    { id: 'label', header: 'Ref', cell: (row) => row.label },
    {
      id: 'qty',
      header: 'Moved',
      cell: (row) => (
        <span className="tabular-nums">
          {row.qty} {row.unit}
        </span>
      ),
    },
    { id: 'who', header: 'By', cell: (row) => row.employeeName || '—' },
    { id: 'notes', header: 'Notes', cell: (row) => row.notes || '—' },
  ];

  if (!canView) {
    return (
      <>
        <PageHeader kicker="Storage" title={meta.title} />
        <p className="text-sm text-muted">You need lots or plastic manage permission.</p>
      </>
    );
  }

  const lotTotal = area?.lots.length ?? 0;
  const plasticTotal = area?.plastic.length ?? 0;
  const historyTotal = area?.recentMovements.length ?? 0;

  return (
    <>
      <DelayedLoadingOverlay active={isLoading || transferring} />
      <PageHeader kicker="Storage" title={area?.name ?? meta.title} />
      <p className="mb-6 max-w-2xl text-sm text-muted">
        {area?.description ?? meta.transferHint ?? ''}
      </p>
      {isError ? <p className="mb-4 text-sm text-danger">Unable to load this storage area.</p> : null}

      <div className="mb-8 max-w-md space-y-2">
        <Label htmlFor="storage-search">Search this area</Label>
        <Input
          id="storage-search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Item, lot, size, shelf, availability…"
          autoComplete="off"
        />
        <p className="text-xs text-muted">
          Search with a full word or a few letters. Matches item, lot, size, quantity left, shelf,
          and status on this page only.
        </p>
        {searchActive ? (
          <p className="text-xs text-muted">
            {kind !== 'stationery'
              ? `${filteredLots.length} of ${lotTotal} lot${lotTotal === 1 ? '' : 's'}`
              : null}
            {kind !== 'stationery' && kind !== 'inside_lab' ? ' · ' : null}
            {kind !== 'inside_lab'
              ? `${filteredPlastic.length} of ${plasticTotal} pack row${plasticTotal === 1 ? '' : 's'}`
              : null}
            {' · '}
            {filteredHistory.length} of {historyTotal} movement
            {historyTotal === 1 ? '' : 's'}
          </p>
        ) : null}
      </div>

      {kind !== 'stationery' ? (
        <StoragePreviewTable
          title="Measured lots"
          columns={lotColumns}
          rows={filteredLots}
          loading={isLoading}
          emptyTitle={searchActive ? 'No matching measured lots' : 'No measured lots here'}
          emptyDescription={
            searchActive
              ? 'Try a different item name, lot, quantity, shelf, or status.'
              : kind === 'stock_room'
                ? 'Receive chemicals/reagents into Stock room, then transfer them to Inside lab.'
                : 'Transfer lots from Stock room, or create output lots via Inside lab work.'
          }
        />
      ) : null}

      {kind !== 'inside_lab' ? (
        <StoragePreviewTable
          title="Pack stock"
          columns={plasticColumns}
          rows={filteredPlastic}
          loading={isLoading}
          emptyTitle={searchActive ? 'No matching pack stock' : 'No pack stock here'}
          emptyDescription={
            searchActive
              ? 'Try a different item name, size, quantity left, or shelf.'
              : 'Receive plasticware or stationery via Receive and attach to this usage area.'
          }
        />
      ) : null}

      <StoragePreviewTable
        title="Recent history"
        columns={historyColumns}
        rows={filteredHistory}
        loading={isLoading}
        emptyTitle={searchActive ? 'No matching movements' : 'No movements yet'}
        emptyDescription={
          searchActive
            ? 'Try a different item, movement type, employee, or note.'
            : 'Receives, transfers, take-outs, and consumption appear here.'
        }
      />
    </>
  );
}
