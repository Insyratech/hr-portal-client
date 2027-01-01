'use client';

import { Label } from '@/components/ui/label';
import { InventorySearchSelect } from '@/features/inventory/inventory-search-select';
import type { InventoryDistilledWaterStock } from '@/types/api';

export function isDistilledWaterChoice(
  stock: InventoryDistilledWaterStock | undefined,
  catalogItemId: string | null | undefined,
  name?: string,
): boolean {
  if (stock?.catalogItemId && catalogItemId && stock.catalogItemId === catalogItemId) return true;
  return (name ?? '').trim().toLowerCase() === 'distilled water';
}

export function DistilledWaterBottleSelect({
  id,
  stock,
  value,
  onChange,
  loading,
  loadError = false,
}: {
  id: string;
  stock: InventoryDistilledWaterStock | undefined;
  value: string;
  onChange: (lotId: string) => void;
  loading: boolean;
  loadError?: boolean;
}) {
  const bottles = stock?.bottles ?? [];
  return (
    <div className="space-y-1">
      <Label htmlFor={id}>Distilled water bottle</Label>
      <p className="text-xs text-muted">
        Total available {stock ? `${stock.totalRemainingMl} mL` : '—'}. Choose the bottle you are using.
      </p>
      {loadError ? (
        <p className="text-xs text-danger">Unable to load distilled water bottles.</p>
      ) : null}
      {!loading && !loadError && bottles.length === 0 ? (
        <p className="text-xs text-danger">No distilled water bottle is available on Inside lab.</p>
      ) : null}
      <InventorySearchSelect
        id={id}
        label="Distilled water bottle"
        value={value}
        onChange={onChange}
        disabled={loading || loadError}
        emptyLabel={loading ? 'Loading…' : 'Select bottle'}
        searchPlaceholder="Search lab code…"
        options={bottles.map((bottle) => ({
          value: bottle.lotId,
          name: bottle.labId,
          label: `${bottle.labId} · ${bottle.remainingMl} mL left`,
          searchTerms: [bottle.labId, `${bottle.remainingMl} mL`],
        }))}
      />
    </div>
  );
}
