'use client';

import { useId, useMemo } from 'react';
import { Label } from '@/components/ui/label';
import { formatCatalogItemLabel } from '@/features/inventory/inventory-constants';
import { InventorySearchSelect } from '@/features/inventory/inventory-search-select';

/** Minimal catalog shape for receive + Manual protocol pickers. */
export type InventoryCatalogPickItem = {
  id: string;
  name: string;
  brandName?: string | null;
  catalogNumber?: string | null;
  casNumber?: string | null;
  categoryName?: string;
  unit?: string;
  notes?: string | null;
  searchTerms?: readonly string[];
};

export function InventoryCatalogItemPicker({
  id,
  label = 'Catalog item',
  value,
  onChange,
  catalogItems,
  required = false,
  emptyLabel = 'Select item',
  disabled = false,
  notFoundLabel,
  onNotFound,
}: {
  id?: string;
  label?: string;
  value: string;
  onChange: (catalogItemId: string) => void;
  catalogItems: readonly InventoryCatalogPickItem[];
  required?: boolean;
  emptyLabel?: string;
  disabled?: boolean;
  notFoundLabel?: string;
  onNotFound?: () => void;
}) {
  const autoId = useId();
  const fieldId = id ?? autoId;

  const options = useMemo(
    () =>
      catalogItems
        .map((item) => ({
          value: item.id,
          name: item.name,
          label: formatCatalogItemLabel(item, { withUnit: true }),
          searchTerms: [
            item.brandName,
            item.catalogNumber,
            item.casNumber,
            item.categoryName,
            item.unit,
            item.notes,
            ...(item.searchTerms ?? []),
          ],
        }))
        .sort((a, b) => a.label.localeCompare(b.label)),
    [catalogItems],
  );

  return (
    <div className="space-y-1">
      <Label htmlFor={fieldId}>{label}</Label>
      {required ? (
        <input
          type="text"
          className="sr-only"
          tabIndex={-1}
          value={value}
          required
          readOnly
          aria-hidden
        />
      ) : null}
      <InventorySearchSelect
        id={fieldId}
        label={label}
        value={value}
        onChange={onChange}
        options={options}
        emptyLabel={emptyLabel}
        searchPlaceholder="Search name, short name, size, brand, or catalogue…"
        disabled={disabled}
        notFoundLabel={notFoundLabel}
        onNotFound={onNotFound}
      />
    </div>
  );
}
