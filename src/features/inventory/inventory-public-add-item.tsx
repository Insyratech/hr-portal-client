'use client';

import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { StatusMessage } from '@/components/ui/status-message';
import { MANUAL_PROTOCOL_UNITS, SELECT_CLASS } from '@/features/inventory/inventory-constants';
import { apiErrorMessage } from '@/lib/api-error';
import {
  useCreateInventoryPublicAddItemMutation,
  useGetInventoryPublicAddItemOptionsQuery,
  useLazyLookupInventoryPublicAddItemQuery,
} from '@/store/api/api';
import type {
  InventoryEmployeeOption,
  InventoryPublicAddItemLookup,
  InventoryPublicAddItemResult,
  InventoryUserAddedRole,
} from '@/types/api';

const ROLE_TITLES: Record<InventoryUserAddedRole, string> = {
  master_mix: 'Add master mix',
  nfw: 'Add NFW',
  depc: 'Add DEPC',
  primer: 'Add primer',
  dna: 'Add DNA',
  kit: 'Add kit',
  catalog: 'Add item',
  stock_lot: 'Add item',
  plastic: 'Add item',
  storage_guide: 'Add item',
};

function isKitCategory(code: string, name: string): boolean {
  const normalizedCode = code.trim().toUpperCase();
  const normalizedName = name.trim().toLowerCase();
  return normalizedCode === 'KITS' || normalizedCode === 'KIT' || normalizedName === 'kits' || normalizedName === 'kit';
}

export function InventoryPublicAddItemDialog({
  token,
  role,
  employeeId,
  employees,
  activityName,
  usageMode,
  open,
  onClose,
  onAdded,
}: {
  token: string;
  role: InventoryUserAddedRole;
  employeeId: string;
  employees: readonly InventoryEmployeeOption[];
  activityName?: string;
  usageMode?: string;
  open: boolean;
  onClose: () => void;
  onAdded: (result: InventoryPublicAddItemResult) => void;
}) {
  const { data, isLoading, isError, error } = useGetInventoryPublicAddItemOptionsQuery(token, {
    skip: !open || !token,
  });
  const [lookup, { isFetching: lookingUp }] = useLazyLookupInventoryPublicAddItemQuery();
  const [createItem, { isLoading: saving }] = useCreateInventoryPublicAddItemMutation();

  const [catalogNumber, setCatalogNumber] = useState('');
  const [lookupResult, setLookupResult] = useState<InventoryPublicAddItemLookup | null>(null);
  const [name, setName] = useState('');
  const [casNumber, setCasNumber] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [lotNumber, setLotNumber] = useState('');
  const [sizeLabel, setSizeLabel] = useState('');
  const [remainingQty, setRemainingQty] = useState('');
  const [unit, setUnit] = useState('ml');
  const [locationId, setLocationId] = useState('');
  const [selectedEmployeeId, setSelectedEmployeeId] = useState(employeeId);
  const [formError, setFormError] = useState<string | null>(null);

  const options = data?.data;
  const employeeChoices = employees.length ? employees : (options?.employees ?? []);
  const selectedCategory = (options?.categories ?? []).find((row) => row.id === categoryId);
  const packRole =
    role === 'plastic' ||
    lookupResult?.deductionMode === 'box' ||
    selectedCategory?.deductionMode === 'box';
  const kitRole = role === 'kit';

  const categories = useMemo(() => {
    const rows = options?.categories ?? [];
    if (role === 'plastic') return rows.filter((row) => row.deductionMode === 'box');
    if (kitRole) return rows.filter((row) => isKitCategory(row.code, row.name));
    if (role === 'storage_guide') return rows;
    return rows.filter((row) => row.deductionMode === 'measured' && !isKitCategory(row.code, row.name));
  }, [kitRole, options?.categories, role]);

  useEffect(() => {
    if (!open) return;
    setCatalogNumber('');
    setLookupResult(null);
    setName('');
    setCasNumber('');
    setCategoryId('');
    setLotNumber('');
    setSizeLabel('');
    setRemainingQty('');
    setUnit(kitRole ? 'reactions' : packRole ? 'pack' : 'ml');
    setLocationId('');
    setSelectedEmployeeId(employeeId);
    setFormError(null);
  }, [employeeId, open, role]);

  async function onLookup() {
    setFormError(null);
    const number = catalogNumber.trim();
    if (!number) {
      setFormError('Enter the catalogue number.');
      return;
    }
    try {
      const result = await lookup({ token, catalogNumber: number }).unwrap();
      setLookupResult(result.data);
      if (result.data.found) {
        setName(result.data.name);
        setCasNumber(result.data.casNumber);
        setCategoryId(result.data.categoryId ?? '');
        setUnit(kitRole ? 'reactions' : result.data.unit || (packRole ? 'pack' : 'ml'));
      } else {
        setName('');
        setCasNumber('');
        setCategoryId(kitRole ? (categories[0]?.id ?? '') : '');
        setUnit(kitRole ? 'reactions' : packRole ? 'pack' : 'ml');
      }
    } catch (cause) {
      setLookupResult(null);
      setFormError(apiErrorMessage(cause, 'Unable to look up the catalogue number.'));
    }
  }

  async function onSave() {
    setFormError(null);
    if (!selectedEmployeeId) {
      setFormError('Select your name.');
      return;
    }
    if (!lookupResult) {
      setFormError('Look up the catalogue number first.');
      return;
    }
    const qty = Number(remainingQty);
    if (!Number.isFinite(qty) || qty <= 0) {
      setFormError(packRole ? 'Enter the remaining packs.' : 'Enter the remaining amount.');
      return;
    }
    if (!locationId) {
      setFormError('Select the storage location.');
      return;
    }
    if (!lookupResult.found) {
      if (!name.trim()) {
        setFormError('Enter the item name.');
        return;
      }
      if (!categoryId) {
        setFormError('Select the type of material.');
        return;
      }
    }
    if (packRole && !sizeLabel.trim()) {
      setFormError('Enter the size.');
      return;
    }
    if (!packRole && !lotNumber.trim()) {
      setFormError('Enter the lot number.');
      return;
    }
    try {
      const result = await createItem({
        token,
        body: {
          employeeId: selectedEmployeeId,
          role,
          catalogNumber: catalogNumber.trim(),
          name: lookupResult.found ? undefined : name.trim(),
          casNumber: lookupResult.found ? undefined : casNumber.trim(),
          categoryId: lookupResult.found ? undefined : categoryId,
          lotNumber: packRole ? undefined : lotNumber.trim(),
          remainingQty: qty,
          unit: kitRole ? 'reactions' : packRole ? 'pack' : unit,
          locationId,
          sizeLabel: packRole ? sizeLabel.trim() : undefined,
          activityName,
          usageMode,
        },
      }).unwrap();
      onAdded(result.data);
      onClose();
    } catch (cause) {
      setFormError(apiErrorMessage(cause, 'Unable to add this item.'));
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => (!next ? onClose() : undefined)}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogTitle>{ROLE_TITLES[role]}</DialogTitle>
        <DialogDescription>
          Enter the catalogue number. If it is already in the catalog, the name is filled in. If it is
          new, add the item details.
        </DialogDescription>

        {isLoading ? <p className="text-sm text-muted">Loading…</p> : null}
        {isError ? (
          <StatusMessage tone="danger">{apiErrorMessage(error, 'Unable to load the form.')}</StatusMessage>
        ) : null}

        <div className="space-y-3">
          {!employeeId ? (
            <div>
              <Label htmlFor="add-item-employee">Your name</Label>
              <select
                id="add-item-employee"
                className={SELECT_CLASS}
                value={selectedEmployeeId}
                onChange={(event) => setSelectedEmployeeId(event.target.value)}
              >
                <option value="">Select name</option>
                {employeeChoices.map((employee) => (
                  <option key={employee.id} value={employee.id}>
                    {employee.fullName} ({employee.employeeCode})
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <div>
            <Label htmlFor="add-item-catalog-number">Catalogue number</Label>
            <div className="flex gap-2">
              <Input
                id="add-item-catalog-number"
                value={catalogNumber}
                onChange={(event) => {
                  setCatalogNumber(event.target.value);
                  setLookupResult(null);
                }}
                autoComplete="off"
              />
              <Button type="button" variant="outline" disabled={lookingUp} onClick={() => void onLookup()}>
                {lookingUp ? 'Looking…' : 'Find'}
              </Button>
            </div>
          </div>

          {lookupResult?.found ? (
            <div className="rounded border border-border px-3 py-2 text-sm">
              <p className="font-medium">{lookupResult.name}</p>
              <p className="text-xs text-muted">
                {[lookupResult.categoryName, lookupResult.casNumber, lookupResult.unit]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </div>
          ) : null}

          {lookupResult && !lookupResult.found ? (
            <>
              <div>
                <Label htmlFor="add-item-name">Item name</Label>
                <Input
                  id="add-item-name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  autoComplete="off"
                />
              </div>
              <div>
                <Label htmlFor="add-item-cas">CAS number</Label>
                <Input
                  id="add-item-cas"
                  value={casNumber}
                  onChange={(event) => setCasNumber(event.target.value)}
                  autoComplete="off"
                />
              </div>
              <div>
                <Label htmlFor="add-item-category">Type of material</Label>
                <select
                  id="add-item-category"
                  className={SELECT_CLASS}
                  value={categoryId}
                  onChange={(event) => setCategoryId(event.target.value)}
                >
                  <option value="">Select type</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>
            </>
          ) : null}

          {lookupResult ? (
            <>
              {packRole ? (
                <div>
                  <Label htmlFor="add-item-size">Size</Label>
                  <Input
                    id="add-item-size"
                    value={sizeLabel}
                    onChange={(event) => setSizeLabel(event.target.value)}
                    autoComplete="off"
                  />
                </div>
              ) : (
                <div>
                  <Label htmlFor="add-item-lot">Lot number</Label>
                  <Input
                    id="add-item-lot"
                    value={lotNumber}
                    onChange={(event) => setLotNumber(event.target.value)}
                    autoComplete="off"
                  />
                </div>
              )}
              <div className={packRole || kitRole || lookupResult.found ? '' : 'grid grid-cols-[1fr_5.5rem] gap-2'}>
                <div>
                  <Label htmlFor="add-item-qty">{packRole ? 'Remaining packs' : 'Remaining amount'}</Label>
                  <Input
                    id="add-item-qty"
                    type="number"
                    min={packRole ? 1 : 0.0001}
                    step={packRole ? 1 : 'any'}
                    value={remainingQty}
                    onChange={(event) => setRemainingQty(event.target.value)}
                  />
                </div>
                {!packRole && !kitRole && !lookupResult.found ? (
                  <div>
                    <Label htmlFor="add-item-unit">Unit</Label>
                    <select
                      id="add-item-unit"
                      className={SELECT_CLASS}
                      value={unit}
                      onChange={(event) => setUnit(event.target.value)}
                    >
                      {MANUAL_PROTOCOL_UNITS.map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : null}
              </div>
              {lookupResult.found && !packRole && !kitRole ? (
                <p className="text-xs text-muted">Amount is in {lookupResult.unit || unit}.</p>
              ) : null}
              <div>
                <Label htmlFor="add-item-location">Storage location</Label>
                <select
                  id="add-item-location"
                  className={SELECT_CLASS}
                  value={locationId}
                  onChange={(event) => setLocationId(event.target.value)}
                >
                  <option value="">Select location</option>
                  {(options?.locations ?? []).map((location) => (
                    <option key={location.id} value={location.id}>
                      {location.name}
                    </option>
                  ))}
                </select>
              </div>
            </>
          ) : null}

          {formError ? <StatusMessage tone="danger">{formError}</StatusMessage> : null}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="button" disabled={saving || !lookupResult} onClick={() => void onSave()}>
              {saving ? 'Saving…' : 'Save item'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
