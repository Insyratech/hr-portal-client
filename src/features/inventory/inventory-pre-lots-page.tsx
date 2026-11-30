'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { DataTable } from '@/components/dashboard/data-table';
import { PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SELECT_CLASS, formatCatalogItemLabel } from '@/features/inventory/inventory-constants';
import { apiErrorMessage } from '@/lib/api-error';
import { useToast } from '@/hooks/use-toast';
import { useAppSelector } from '@/store/hooks';
import { PERMISSIONS } from '@/types/permissions';
import {
  useGetInventoryCatalogQuery,
  useGetInventoryLocationsQuery,
  useGetInventoryPreLotsQuery,
  usePromoteInventoryPreLotMutation,
} from '@/store/api/api';
import type { InventoryPreLot } from '@/types/api';

function formatWhen(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString();
}

function formatComponents(row: InventoryPreLot): string {
  return row.components
    .map((component) => {
      const qty =
        component.quantityValue === null || component.quantityValue === undefined
          ? ''
          : `${component.quantityValue}${component.quantityUnit ? ` ${component.quantityUnit}` : ''}`;
      return `${component.name}${qty ? ` ${qty}` : ''}`.trim();
    })
    .join(' · ');
}

function matchesSearch(row: InventoryPreLot, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const haystack = [
    row.recipeName,
    row.activityName,
    row.employeeName,
    row.employeeCode,
    row.centralQrName,
    row.suggestedCatalogItemName,
    row.notes,
    formatComponents(row),
  ]
    .join(' ')
    .toLowerCase();
  return haystack.includes(q);
}

export function InventoryPreLotsPage() {
  const permissions = useAppSelector((state) => state.permissions.permissions);
  const canManage = permissions.includes(PERMISSIONS.INVENTORY_LOTS_MANAGE);
  const toast = useToast();
  const { data, isLoading, isError, refetch } = useGetInventoryPreLotsQuery(undefined, {
    skip: !canManage,
  });
  const { data: catalogData } = useGetInventoryCatalogQuery(undefined, { skip: !canManage });
  const { data: locationsData } = useGetInventoryLocationsQuery(undefined, { skip: !canManage });
  const [promote, { isLoading: promoting }] = usePromoteInventoryPreLotMutation();

  const [search, setSearch] = useState('');
  const [active, setActive] = useState<InventoryPreLot | null>(null);
  const [catalogItemId, setCatalogItemId] = useState('');
  const [locationId, setLocationId] = useState('');
  const [qty, setQty] = useState('');
  const [unit, setUnit] = useState('');
  const [notes, setNotes] = useState('');

  const allRows = data?.data ?? [];
  const filteredRows = useMemo(
    () => allRows.filter((row) => matchesSearch(row, search)),
    [allRows, search],
  );

  const catalogItems = useMemo(
    () => (catalogData?.data ?? []).filter((item) => item.status === 'active'),
    [catalogData?.data],
  );
  const locations = useMemo(
    () => (locationsData?.data ?? []).filter((item) => item.status === 'active'),
    [locationsData?.data],
  );

  function openPromote(row: InventoryPreLot) {
    setActive(row);
    setCatalogItemId(row.suggestedCatalogItemId ?? '');
    setLocationId(locations[0]?.id ?? '');
    setQty(
      row.suggestedQty === null || row.suggestedQty === undefined ? '' : String(row.suggestedQty),
    );
    setUnit(row.suggestedUnit || '');
    setNotes('');
  }

  function closePromote() {
    if (promoting) return;
    setActive(null);
  }

  async function onPromote() {
    if (!active) return;
    const parsedQty = Number(qty);
    if (!catalogItemId.trim()) {
      toast.error('Select the catalog item for this prepared reagent.');
      return;
    }
    if (!locationId.trim()) {
      toast.error('Select where the new lot is stored.');
      return;
    }
    if (!Number.isFinite(parsedQty) || parsedQty <= 0) {
      toast.error('Enter a positive output quantity.');
      return;
    }

    try {
      const result = await promote({
        id: active.id,
        body: {
          catalogItemId: catalogItemId.trim(),
          locationId: locationId.trim(),
          qty: parsedQty,
          unit: unit.trim() || undefined,
          notes: notes.trim() || undefined,
        },
      }).unwrap();
      toast.success(`Created lot ${result.data.lot.lotCode}.`);
      setActive(null);
      void refetch();
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to create the lot from this preparation.'));
    }
  }

  if (!canManage) {
    return (
      <>
        <PageHeader kicker="Inventory" title="Pre-lot" />
        <p className="text-sm text-muted">You need lots manage permission.</p>
      </>
    );
  }

  return (
    <>
      <PageHeader
        kicker="Inventory"
        title="Pre-lot"
        actions={
          <Button asChild variant="outline">
            <Link href="/inventory/lots">Lots</Link>
          </Button>
        }
      />
      <p className="mb-6 max-w-2xl text-sm text-muted">
        Reagent preparations that did not create a stock lot yet. Create a lot here to assign a QR
        bottle and show the code on the inventory log.
      </p>
      {isError ? <p className="mb-4 text-sm">Unable to load pre-lot reagents.</p> : null}

      <div className="mb-4 max-w-md space-y-2">
        <Label htmlFor="pre-lots-search">Search</Label>
        <Input
          id="pre-lots-search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Recipe, employee, components…"
          autoComplete="off"
        />
        <p className="text-xs text-muted">
          Showing {filteredRows.length} of {allRows.length}
          {search.trim() ? ' matching' : ''} preparation
          {allRows.length === 1 ? '' : 's'} without a lot.
        </p>
      </div>

      <DataTable
        loading={isLoading}
        emptyTitle={search.trim() ? 'No matching preparations' : 'No pre-lot reagents'}
        emptyDescription={
          search.trim()
            ? 'Try a different search term.'
            : 'When a reagent recipe runs without creating an output lot, it appears here until you create one.'
        }
        columns={[
          {
            id: 'when',
            header: 'When',
            cell: (row) => formatWhen(row.createdAt),
          },
          {
            id: 'employee',
            header: 'Employee',
            cell: (row) => (
              <span className="block">
                <span className="block">{row.employeeName || '—'}</span>
                {row.employeeCode ? (
                  <span className="text-xs text-muted">{row.employeeCode}</span>
                ) : null}
              </span>
            ),
          },
          {
            id: 'recipe',
            header: 'Recipe',
            cell: (row) => (
              <span className="block">
                <span className="block font-medium">{row.recipeName || '—'}</span>
                <span className="text-xs text-muted">
                  {[row.activityName, row.centralQrName].filter(Boolean).join(' · ') || '—'}
                </span>
              </span>
            ),
          },
          {
            id: 'components',
            header: 'Components',
            cell: (row) => (
              <span className="max-w-xs text-sm text-muted">{formatComponents(row) || '—'}</span>
            ),
          },
          {
            id: 'suggested',
            header: 'Suggested item',
            cell: (row) => row.suggestedCatalogItemName || '—',
          },
          {
            id: 'actions',
            header: '',
            cell: (row) => (
              <div className="flex justify-end">
                <Button type="button" size="sm" onClick={() => openPromote(row)}>
                  Create lot
                </Button>
              </div>
            ),
          },
        ]}
        rows={filteredRows}
      />

      <Dialog open={Boolean(active)} onOpenChange={(open) => (!open ? closePromote() : undefined)}>
        <DialogContent className="max-w-lg">
          <DialogTitle>Create lot from preparation</DialogTitle>
          <DialogDescription>
            {active
              ? `${active.recipeName || 'Reagent'} · ${formatWhen(active.createdAt)}`
              : 'Link this preparation to a new inventory lot.'}
          </DialogDescription>

          <div className="mt-4 space-y-4">
            <div className="space-y-2">
              <Label htmlFor="pre-lot-catalog">Catalog item</Label>
              <select
                id="pre-lot-catalog"
                className={SELECT_CLASS}
                value={catalogItemId}
                onChange={(event) => {
                  const nextId = event.target.value;
                  setCatalogItemId(nextId);
                  const item = catalogItems.find((entry) => entry.id === nextId);
                  if (item && !unit.trim()) setUnit(item.unit);
                }}
              >
                <option value="">Select catalog item…</option>
                {catalogItems.map((item) => (
                  <option key={item.id} value={item.id}>
                    {formatCatalogItemLabel(item, { withCategory: true, withUnit: true })}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="pre-lot-location">Location</Label>
              <select
                id="pre-lot-location"
                className={SELECT_CLASS}
                value={locationId}
                onChange={(event) => setLocationId(event.target.value)}
              >
                <option value="">Select location…</option>
                {locations.map((location) => (
                  <option key={location.id} value={location.id}>
                    {location.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="pre-lot-qty">Quantity</Label>
                <Input
                  id="pre-lot-qty"
                  type="number"
                  min="0"
                  step="any"
                  value={qty}
                  onChange={(event) => setQty(event.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="pre-lot-unit">Unit</Label>
                <Input
                  id="pre-lot-unit"
                  value={unit}
                  onChange={(event) => setUnit(event.target.value)}
                  placeholder="mL"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="pre-lot-notes">Notes (optional)</Label>
              <Input
                id="pre-lot-notes"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Label notes for the lot"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={closePromote} disabled={promoting}>
                Cancel
              </Button>
              <Button type="button" onClick={() => void onPromote()} disabled={promoting}>
                {promoting ? 'Creating…' : 'Create lot'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
