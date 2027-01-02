'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { PageHeader } from '@/components/layout/page-header';
import { Meta } from '@/components/layout/meta';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DelayedLoadingOverlay } from '@/components/ui/delayed-loading-overlay';
import { InventoryCatalogItemPicker } from '@/features/inventory/inventory-catalog-item-picker';
import {
  SELECT_CLASS,
  formatCatalogItemLabel,
  formatDeductionModeLabel,
  formatQtyChips,
  parseQtyChipsInput,
} from '@/features/inventory/inventory-constants';
import {
  clearReceiveJourneyDraft,
  emptyKitComponent,
  emptyReceiveJourneyDraft,
  loadReceiveJourneyDraft,
  MAX_RECEIVE_QUANTITY,
  saveReceiveJourneyDraft,
  type ReceiveJourneyDraft,
  type ReceiveJourneyStep,
} from '@/features/inventory/inventory-receive-draft';
import { apiErrorMessage } from '@/lib/api-error';
import { useToast } from '@/hooks/use-toast';
import { useAppSelector } from '@/store/hooks';
import { PERMISSIONS } from '@/types/permissions';
import {
  useGetInventoryCatalogQuery,
  useGetInventoryCategoriesQuery,
  useGetInventoryCentralQrsQuery,
  useGetInventoryLocationsQuery,
  useReceiveInventoryLotMutation,
  useReceiveInventoryPlasticStockMutation,
  useUpdateInventoryCatalogItemMutation,
  useUploadInventoryLotDocumentMutation,
} from '@/store/api/api';
import type { InventoryCategory, InventoryCatalogItem } from '@/types/api';
import { todayInIst } from '@/lib/ist-format';

function formatTotalAmount(amount: string, quantity: string): string {
  return String(Math.round(Number(amount) * Number(quantity) * 10000) / 10000);
}

function isKitCategory(category: InventoryCategory | null): boolean {
  if (!category) return false;
  const code = category.code.trim().toUpperCase();
  const name = category.name.trim().toLowerCase();
  return code === 'KITS' || code === 'KIT' || name === 'kits' || name === 'kit';
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Unable to read file.'));
    reader.readAsDataURL(file);
  });
}

const PHYSICAL_STATES = ['Solid', 'Liquid', 'Gas', 'Powder', 'Gel', 'Other'] as const;

/** Reject non-numeric tokens; parseQtyChipsInput only filters them out. */
function validateQtyChipsField(raw: string, opts: { integers: boolean }): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const parts = trimmed
    .split(/[,;\s]+/)
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length > 15) return 'At most 15 qty chips are allowed.';
  const nums = parts.map((part) => Number(part));
  if (nums.some((n) => !Number.isFinite(n) || n <= 0)) {
    return opts.integers
      ? 'Pack chips must be a comma-separated list of whole numbers.'
      : 'Qty chips must be a comma-separated list of positive numbers.';
  }
  if (opts.integers && nums.some((n) => !Number.isInteger(n))) {
    return 'Pack qty chips must be whole numbers.';
  }
  return null;
}

const STEPS: Array<{ step: ReceiveJourneyStep; title: string; subtitle: string }> = [
  { step: 1, title: 'Usage area', subtitle: 'Area QR and category' },
  { step: 2, title: 'Item details', subtitle: 'Fields for this category' },
  { step: 3, title: 'Confirm', subtitle: 'Review and receive' },
];

export function InventoryReceiveJourneyPage() {
  const router = useRouter();
  const toast = useToast();
  const permissions = useAppSelector((state) => state.permissions.permissions);
  const canLots = permissions.includes(PERMISSIONS.INVENTORY_LOTS_MANAGE);
  const canPlastic = permissions.includes(PERMISSIONS.INVENTORY_PLASTIC_MANAGE) || canLots;
  const canManage = canLots || canPlastic;

  const { data: catalogData } = useGetInventoryCatalogQuery(undefined, { skip: !canManage });
  const { data: categoriesData } = useGetInventoryCategoriesQuery(undefined, { skip: !canManage });
  const { data: locationsData } = useGetInventoryLocationsQuery(undefined, { skip: !canManage });
  const { data: centralData } = useGetInventoryCentralQrsQuery(undefined, { skip: !canManage });

  const [receiveLot, { isLoading: receivingLot }] = useReceiveInventoryLotMutation();
  const [receivePlastic, { isLoading: receivingPlastic }] =
    useReceiveInventoryPlasticStockMutation();
  const [updateCatalog, { isLoading: updatingCatalog }] = useUpdateInventoryCatalogItemMutation();
  const [uploadDocument, { isLoading: uploadingDocument }] =
    useUploadInventoryLotDocumentMutation();
  const [sdsFile, setSdsFile] = useState<File | null>(null);
  const [coaFile, setCoaFile] = useState<File | null>(null);
  const [tdsFile, setTdsFile] = useState<File | null>(null);

  const [draft, setDraft] = useState<ReceiveJourneyDraft>(() =>
    emptyReceiveJourneyDraft(todayInIst()),
  );
  const [hydrated, setHydrated] = useState(false);
  const [closeOpen, setCloseOpen] = useState(false);
  const [stepError, setStepError] = useState<string | null>(null);

  useEffect(() => {
    const saved = loadReceiveJourneyDraft();
    if (saved) setDraft(saved);
    else setDraft(emptyReceiveJourneyDraft(todayInIst()));
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveReceiveJourneyDraft(draft);
  }, [draft, hydrated]);

  const categories = useMemo(
    () =>
      (categoriesData?.data ?? [])
        .slice()
        .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name)),
    [categoriesData?.data],
  );
  const locations = useMemo(
    () => (locationsData?.data ?? []).filter((item) => item.status === 'active'),
    [locationsData?.data],
  );
  const centralQrs = useMemo(
    () =>
      (centralData?.data ?? []).filter(
        (item) =>
          item.status === 'active' &&
          item.kind !== 'storage_guide' &&
          item.kind !== 'distilled_water',
      ),
    [centralData?.data],
  );

  useEffect(() => {
    if (!draft.centralQrId || !centralData?.data) return;
    const selected = centralData.data.find((item) => item.id === draft.centralQrId);
    if (selected && (selected.kind === 'storage_guide' || selected.kind === 'distilled_water')) {
      setDraft((current) => ({ ...current, centralQrId: '' }));
    }
  }, [centralData?.data, draft.centralQrId]);

  const selectedCategory = categories.find((c) => c.id === draft.categoryId) ?? null;
  const isBox = selectedCategory?.deductionMode === 'box';
  const isMeasured = selectedCategory?.deductionMode === 'measured';
  const isKit = isKitCategory(selectedCategory);

  const catalogItems = useMemo(() => {
    const items = (catalogData?.data ?? []).filter((item) => item.status === 'active');
    if (!draft.categoryId) return items;
    return items.filter((item) => item.categoryId === draft.categoryId);
  }, [catalogData?.data, draft.categoryId]);

  const selectedItem = catalogItems.find((item) => item.id === draft.catalogItemId) ?? null;
  const selectedRoom = centralQrs.find((room) => room.id === draft.centralQrId) ?? null;
  const selectedLocation = locations.find((loc) => loc.id === draft.locationId) ?? null;

  const isLoading = receivingLot || receivingPlastic || updatingCatalog || uploadingDocument;

  function patch(partial: Partial<ReceiveJourneyDraft>) {
    setDraft((current) => ({ ...current, ...partial }));
    setStepError(null);
  }

  function validateStep1(): string | null {
    if (!draft.centralQrId) return 'Select a usage area.';
    if (!draft.categoryId) return 'Select a category.';
    if (!draft.locationId) return 'Select a shelf / location.';
    if (isBox && !canPlastic) return 'You cannot receive pack categories.';
    if (isMeasured && !canLots) return 'You cannot receive measured categories.';
    return null;
  }

  function validateStep2(): string | null {
    if (!selectedCategory) return 'Select a category in step 1.';
    if (!draft.catalogItemId || !selectedItem) return 'Select a catalog item.';
    if (!draft.purchaseDate) return 'Purchase date is required.';
    if (isMeasured) {
      const qty = Number(draft.qty);
      if (!Number.isFinite(qty) || qty <= 0) {
        return isKit
          ? 'Reactions in each kit must be a positive number.'
          : 'Amount received must be a positive number.';
      }
      const quantity = Number(draft.quantity);
      if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_RECEIVE_QUANTITY) {
        return `Quantity must be a whole number between 1 and ${MAX_RECEIVE_QUANTITY}.`;
      }
      if (isKit) {
        if (!draft.kitComponents.some((component) => component.name.trim())) {
          return 'Add at least one kit component.';
        }
        if (draft.kitComponents.some((component) => !component.name.trim())) {
          return 'Enter the name of every kit component.';
        }
      }
      for (const file of [sdsFile, coaFile, tdsFile]) {
        if (file && !file.name.toLowerCase().endsWith('.pdf'))
          return 'SDS, COA, and TDS must be PDF files.';
      }
      const chipsError = validateQtyChipsField(draft.qtyChips, { integers: false });
      if (chipsError) return chipsError;
    } else if (isBox) {
      const boxes = Math.trunc(Number(draft.boxes));
      if (!Number.isFinite(boxes) || boxes <= 0) return 'Packs must be a positive whole number.';
      if (!draft.sizeLabel.trim()) return 'Size / attribute is required (e.g. L).';
      const chipsError = validateQtyChipsField(draft.qtyChips, { integers: true });
      if (chipsError) return chipsError;
    } else {
      return 'Unknown category type.';
    }
    return null;
  }

  function goNext() {
    if (draft.step === 1) {
      const error = validateStep1();
      if (error) {
        setStepError(error);
        return;
      }
      // Reset item when category changes path — keep catalog if still valid.
      if (selectedItem && selectedItem.categoryId !== draft.categoryId) {
        patch({
          step: 2,
          catalogItemId: '',
          brandName: '',
          catalogNumber: '',
          casNumber: '',
          qtyChips: '',
        });
      } else {
        patch({
          step: 2,
          qtyChips:
            draft.qtyChips ||
            (selectedItem?.defaultQtyChips.length
              ? formatQtyChips(selectedItem.defaultQtyChips)
              : isBox
                ? '1, 2, 5'
                : ''),
        });
      }
      return;
    }
    if (draft.step === 2) {
      const error = validateStep2();
      if (error) {
        setStepError(error);
        return;
      }
      patch({ step: 3 });
    }
  }

  function goBack() {
    setStepError(null);
    if (draft.step === 2) patch({ step: 1 });
    if (draft.step === 3) patch({ step: 2 });
  }

  function onDismissConfirmed() {
    clearReceiveJourneyDraft();
    setCloseOpen(false);
    router.push('/inventory');
  }

  async function onSubmit() {
    const error = validateStep1() || validateStep2();
    if (error) {
      setStepError(error);
      return;
    }
    if (!selectedCategory || !selectedItem) return;

    try {
      const brandName = draft.brandName.trim();
      const catalogNumber = draft.catalogNumber.trim();
      const casNumber = draft.casNumber.trim();
      const catalogIdentityChanged =
        brandName !== (selectedItem.brandName ?? '').trim() ||
        catalogNumber !== (selectedItem.catalogNumber ?? '').trim() ||
        casNumber !== (selectedItem.casNumber ?? '').trim();
      if (catalogIdentityChanged) {
        await updateCatalog({
          id: selectedItem.id,
          body: { brandName, catalogNumber, casNumber },
        }).unwrap();
      }

      if (isMeasured) {
        const chips = draft.qtyChips.trim() ? parseQtyChipsInput(draft.qtyChips) : undefined;
        const created = await receiveLot({
          catalogItemId: selectedItem.id,
          locationId: draft.locationId,
          centralQrId: draft.centralQrId,
          supplierName: draft.supplierName.trim(),
          supplierType: draft.supplierType,
          purchaseDate: draft.purchaseDate,
          qty: Number(draft.qty),
          quantity: Number(draft.quantity),
          totalCost: Number(draft.totalCost) || 0,
          expiryDate: draft.expiryDate.trim() || null,
          openedOn: draft.openedOn.trim() || null,
          qtyChips: chips,
          notes: draft.notes.trim(),
          manufacturerLot: draft.manufacturerLot.trim(),
          internalCode: draft.internalCode.trim(),
          batchNumber: draft.batchNumber.trim(),
          manufacturedOn: draft.manufacturedOn.trim() || null,
          packedOn: draft.packedOn.trim() || null,
          molecularFormula: draft.molecularFormula.trim(),
          molecularWeight: draft.molecularWeight.trim(),
          purity: draft.purity.trim(),
          physicalState: draft.physicalState.trim(),
          packingBox: draft.packingBox.trim(),
          storageCondition: draft.storageCondition.trim(),
          storageLocation: draft.storageLocation.trim(),
          storageGuideline: draft.storageGuideline.trim(),
          sdsUrl: draft.sdsUrl.trim(),
          coaUrl: draft.coaUrl.trim(),
          tdsUrl: draft.tdsUrl.trim(),
          unit: isKit ? 'reactions' : selectedItem.unit,
          kitComponents: isKit
            ? draft.kitComponents.map((component) => ({
                name: component.name.trim(),
                mkuId: component.mkuId.trim(),
                refId: component.refId.trim(),
                catalogueId: component.catalogueId.trim(),
                lotNumber: component.lotNumber.trim(),
                batchNumber: component.batchNumber.trim(),
              }))
            : undefined,
        }).unwrap();
        const lotIds = created.data.receivedLotIds?.length
          ? created.data.receivedLotIds
          : [created.data.id];
        const uploads: Array<{ kind: 'sds' | 'coa' | 'tds'; file: File | null }> = [
          { kind: 'sds', file: sdsFile },
          { kind: 'coa', file: coaFile },
          { kind: 'tds', file: tdsFile },
        ];
        let documentError: string | null = null;
        try {
          for (const upload of uploads) {
            if (!upload.file) continue;
            await uploadDocument({
              lotIds,
              kind: upload.kind,
              fileName: upload.file.name,
              contentBase64: await fileToBase64(upload.file),
            }).unwrap();
          }
        } catch (cause) {
          documentError = apiErrorMessage(
            cause,
            'Stock was received, but a PDF could not be uploaded.',
          );
        }
        clearReceiveJourneyDraft();
        if (documentError) toast.error(documentError);
        const quantity = Number(draft.quantity);
        if (quantity > 1) {
          toast.success(
            `Received ${quantity} items as separate lots and attached to ${selectedRoom?.name ?? 'usage area'}.`,
          );
          router.push('/inventory/lots');
        } else {
          toast.success(`Received and attached to ${selectedRoom?.name ?? 'usage area'}.`);
          router.push(`/inventory/lots/${created.data.id}`);
        }
        return;
      }

      const chipsRaw = draft.qtyChips.trim();
      let chips: number[] | undefined;
      if (chipsRaw) {
        chips = parseQtyChipsInput(chipsRaw).map((n) => Math.trunc(n));
      }
      const created = await receivePlastic({
        catalogItemId: selectedItem.id,
        locationId: draft.locationId,
        centralQrId: draft.centralQrId,
        manufacturer: draft.manufacturer.trim(),
        sizeLabel: draft.sizeLabel.trim(),
        boxes: Math.trunc(Number(draft.boxes)),
        totalCost: Number(draft.totalCost) || 0,
        supplierName: draft.supplierName.trim(),
        supplierType: draft.supplierType,
        purchaseDate: draft.purchaseDate,
        qtyChips: chips,
        notes: draft.notes.trim(),
      }).unwrap();
      clearReceiveJourneyDraft();
      toast.success(`Packs received and attached to ${selectedRoom?.name ?? 'usage area'}.`);
      router.push(`/inventory/plastic/${created.data.id}`);
    } catch (cause) {
      toast.error(apiErrorMessage(cause, 'Unable to receive stock.'));
    }
  }

  if (!canManage) {
    return (
      <>
        <PageHeader kicker="Inventory" title="Receive" />
        <p className="text-sm text-muted">You need lots or plastic manage permission.</p>
      </>
    );
  }

  return (
    <>
      <DelayedLoadingOverlay active={isLoading || !hydrated} />
      <div className="mb-4 flex items-start justify-between gap-3">
        <PageHeader kicker="Inventory" title="Receive" />
        <button
          type="button"
          aria-label="Close receive form"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border text-lg leading-none text-muted transition-colors hover:bg-surface hover:text-foreground"
          onClick={() => setCloseOpen(true)}
        >
          ×
        </button>
      </div>
      <p className="mb-6 max-w-2xl text-sm text-muted">
        One receive journey for every category. Choose the usage area first — stock attaches there
        for scanning. Shelf placement is set separately. No per-bottle QR is printed.
      </p>

      <div className="grid gap-6 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <aside className="rounded border border-border bg-surface/40 p-4">
          <Meta>Journey</Meta>
          <ol className="mt-4 space-y-4">
            {STEPS.map((item) => {
              const done = draft.step > item.step;
              const active = draft.step === item.step;
              return (
                <li key={item.step} className="flex gap-3">
                  <span
                    className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                      active
                        ? 'bg-foreground text-background'
                        : done
                          ? 'border border-foreground text-foreground'
                          : 'border border-border text-muted'
                    }`}
                  >
                    {done ? '✓' : item.step}
                  </span>
                  <div>
                    <p
                      className={`text-sm font-medium ${active ? 'text-foreground' : 'text-muted'}`}
                    >
                      {item.title}
                    </p>
                    <p className="text-xs text-muted">{item.subtitle}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </aside>

        <section className="rounded border border-border p-5 sm:p-6">
          {draft.step === 1 ? (
            <StepDestination
              draft={draft}
              categories={categories}
              locations={locations}
              centralQrs={centralQrs}
              onChange={patch}
            />
          ) : null}

          {draft.step === 2 && selectedCategory ? (
            <StepDetails
              draft={draft}
              category={selectedCategory}
              catalogItems={catalogItems}
              selectedItem={selectedItem}
              onChange={patch}
              onSelectCatalog={(item) =>
                patch({
                  catalogItemId: item.id,
                  brandName: (item.brandName ?? '').trim(),
                  catalogNumber: (item.catalogNumber ?? '').trim(),
                  casNumber: (item.casNumber ?? '').trim(),
                  qtyChips: item.defaultQtyChips.length
                    ? formatQtyChips(item.defaultQtyChips)
                    : selectedCategory.deductionMode === 'box'
                      ? '1, 2, 5'
                      : '',
                })
              }
              sdsName={sdsFile?.name ?? ''}
              coaName={coaFile?.name ?? ''}
              tdsName={tdsFile?.name ?? ''}
              onSdsFile={setSdsFile}
              onCoaFile={setCoaFile}
              onTdsFile={setTdsFile}
            />
          ) : null}

          {draft.step === 2 && !selectedCategory ? (
            <p className="text-sm text-danger">
              Category is missing or inactive. Go back and choose a category again.
            </p>
          ) : null}

          {draft.step === 3 ? (
            <StepReview
              draft={draft}
              category={selectedCategory}
              item={selectedItem}
              roomName={selectedRoom?.name ?? '—'}
              locationLabel={
                selectedLocation ? `${selectedLocation.name} (${selectedLocation.code})` : '—'
              }
              sdsName={sdsFile?.name ?? ''}
              coaName={coaFile?.name ?? ''}
              tdsName={tdsFile?.name ?? ''}
            />
          ) : null}

          {stepError ? <p className="mt-4 text-sm text-danger">{stepError}</p> : null}

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
            <div>
              {draft.step > 1 ? (
                <Button type="button" variant="outline" onClick={goBack} disabled={isLoading}>
                  Back
                </Button>
              ) : (
                <Button type="button" variant="outline" onClick={() => setCloseOpen(true)}>
                  Cancel
                </Button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {draft.step < 3 ? (
                <Button type="button" onClick={goNext}>
                  Continue
                </Button>
              ) : (
                <Button type="button" disabled={isLoading} onClick={() => void onSubmit()}>
                  {isLoading ? 'Receiving…' : 'Receive & attach to usage area'}
                </Button>
              )}
            </div>
          </div>
        </section>
      </div>

      <Dialog open={closeOpen} onOpenChange={setCloseOpen}>
        <DialogContent showClose={false}>
          <DialogTitle>Discard receive draft?</DialogTitle>
          <DialogDescription>
            Closing clears the saved draft. Refresh keeps your progress; confirming close erases it.
          </DialogDescription>
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setCloseOpen(false)}>
              Keep editing
            </Button>
            <Button type="button" onClick={onDismissConfirmed}>
              Discard & close
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

function StepDestination({
  draft,
  categories,
  locations,
  centralQrs,
  onChange,
}: {
  draft: ReceiveJourneyDraft;
  categories: InventoryCategory[];
  locations: Array<{ id: string; name: string; code: string }>;
  centralQrs: Array<{ id: string; name: string }>;
  onChange: (partial: Partial<ReceiveJourneyDraft>) => void;
}) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-medium">Usage area</h2>
        <p className="mt-1 text-sm text-muted">
          Pick which usage area this stock attaches to for scanning, then the category. Shelf /
          location is where it sits physically.
        </p>
      </div>
      <div>
        <Label htmlFor="centralQrId">Usage area</Label>
        <select
          id="centralQrId"
          className={SELECT_CLASS}
          value={draft.centralQrId}
          onChange={(event) => onChange({ centralQrId: event.target.value })}
        >
          <option value="">Select usage area</option>
          {centralQrs.map((room) => (
            <option key={room.id} value={room.id}>
              {room.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <Label htmlFor="categoryId">Category</Label>
        <select
          id="categoryId"
          className={SELECT_CLASS}
          value={draft.categoryId}
          onChange={(event) =>
            onChange({
              categoryId: event.target.value,
              catalogItemId: '',
              qtyChips: '',
              qty: '',
              quantity: '1',
              boxes: '',
              sizeLabel: '',
              manufacturer: '',
            })
          }
        >
          <option value="">Select category</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name} ({formatDeductionModeLabel(category.deductionMode)})
            </option>
          ))}
        </select>
      </div>
      <div>
        <Label htmlFor="locationId">Shelf / location</Label>
        <select
          id="locationId"
          className={SELECT_CLASS}
          value={draft.locationId}
          onChange={(event) => onChange({ locationId: event.target.value })}
        >
          <option value="">Select location</option>
          {locations.map((location) => (
            <option key={location.id} value={location.id}>
              {location.name} ({location.code})
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}

function StepDetails({
  draft,
  category,
  catalogItems,
  selectedItem,
  onChange,
  onSelectCatalog,
  sdsName,
  coaName,
  tdsName,
  onSdsFile,
  onCoaFile,
  onTdsFile,
}: {
  draft: ReceiveJourneyDraft;
  category: InventoryCategory;
  catalogItems: InventoryCatalogItem[];
  selectedItem: InventoryCatalogItem | null;
  onChange: (partial: Partial<ReceiveJourneyDraft>) => void;
  onSelectCatalog: (item: InventoryCatalogItem) => void;
  sdsName: string;
  coaName: string;
  tdsName: string;
  onSdsFile: (file: File | null) => void;
  onCoaFile: (file: File | null) => void;
  onTdsFile: (file: File | null) => void;
}) {
  const isBox = category.deductionMode === 'box';
  const isKit = isKitCategory(category);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-medium">{category.name}</h2>
        <p className="mt-1 text-sm text-muted">
          {isBox
            ? 'Pack stock — enter packs, size, and manufacturer (Case → Pack → Unit; we count packs only). Attaches to the usage area from step 1.'
            : isKit
              ? 'Kit stock — enter reactions in each kit, the kit lot and batch, and every component ID. Using the kit later deducts reactions.'
              : 'Measured stock — enter amount in the catalog unit, plus lot, dates, and storage details. Attaches to the usage area from step 1.'}
        </p>
      </div>

      <div>
        <InventoryCatalogItemPicker
          id="catalogItemId"
          label="Catalog item"
          value={draft.catalogItemId}
          catalogItems={catalogItems}
          emptyLabel="Select item"
          onChange={(catalogItemId) => {
            const item = catalogItems.find((row) => row.id === catalogItemId);
            if (item) onSelectCatalog(item);
            else onChange({ catalogItemId: '', brandName: '', catalogNumber: '', casNumber: '' });
          }}
        />
        {catalogItems.length === 0 ? (
          <p className="mt-1 text-xs text-muted">No active catalog items in this category yet.</p>
        ) : null}
      </div>

      {draft.catalogItemId ? (
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <Label htmlFor="catalogNumber">Catalogue number</Label>
            <Input
              id="catalogNumber"
              value={draft.catalogNumber}
              onChange={(event) => onChange({ catalogNumber: event.target.value })}
              maxLength={128}
              placeholder="e.g. A9539 / CAT-123"
            />
          </div>
          <div>
            <Label htmlFor="brandName">Brand name</Label>
            <Input
              id="brandName"
              value={draft.brandName}
              onChange={(event) => onChange({ brandName: event.target.value })}
              maxLength={128}
              placeholder="e.g. Sigma / Thermo"
            />
          </div>
          <div>
            <Label htmlFor="casNumber">CAS number</Label>
            <Input
              id="casNumber"
              value={draft.casNumber}
              onChange={(event) => onChange({ casNumber: event.target.value })}
              maxLength={64}
              placeholder="e.g. 7647-14-5"
            />
          </div>
          <p className="sm:col-span-3 text-xs text-muted">
            Saved on the catalog item when you receive. Fill CAS when the chemical has one.
          </p>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="purchaseDate">Purchase date</Label>
          <Input
            id="purchaseDate"
            type="date"
            value={draft.purchaseDate}
            onChange={(event) => onChange({ purchaseDate: event.target.value })}
          />
        </div>
        <div>
          <Label htmlFor="totalCost">Total cost</Label>
          <Input
            id="totalCost"
            type="number"
            min={0}
            step="0.01"
            value={draft.totalCost}
            onChange={(event) => onChange({ totalCost: event.target.value })}
          />
          {!isBox && Number(draft.quantity) > 1 ? (
            <p className="mt-1 text-xs text-muted">
              Total cost of all {draft.quantity} items, divided across their lots.
            </p>
          ) : null}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="supplierName">Supplier</Label>
          <Input
            id="supplierName"
            value={draft.supplierName}
            onChange={(event) => onChange({ supplierName: event.target.value })}
            placeholder="Vendor or Internal"
          />
        </div>
        <div>
          <Label htmlFor="supplierType">Supplier type</Label>
          <select
            id="supplierType"
            className={SELECT_CLASS}
            value={draft.supplierType}
            onChange={(event) =>
              onChange({
                supplierType: event.target.value === 'internal' ? 'internal' : 'external',
              })
            }
          >
            <option value="external">External</option>
            <option value="internal">Internal</option>
          </select>
        </div>
      </div>

      {isBox ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="manufacturer">Manufacturer</Label>
              <Input
                id="manufacturer"
                value={draft.manufacturer}
                onChange={(event) => onChange({ manufacturer: event.target.value })}
                placeholder="Brand"
              />
            </div>
            <div>
              <Label htmlFor="sizeLabel">Size / attr</Label>
              <Input
                id="sizeLabel"
                value={draft.sizeLabel}
                onChange={(event) => onChange({ sizeLabel: event.target.value })}
                placeholder="L / M / 10µl"
              />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="boxes">Packs</Label>
              <Input
                id="boxes"
                type="number"
                min={1}
                step={1}
                value={draft.boxes}
                onChange={(event) => onChange({ boxes: event.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="qtyChips">Pack chips</Label>
              <Input
                id="qtyChips"
                value={draft.qtyChips}
                onChange={(event) => onChange({ qtyChips: event.target.value })}
                placeholder="1, 2, 5"
              />
            </div>
          </div>
        </>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="qty">{isKit ? 'Reactions in each kit' : 'Amount received'}</Label>
              <Input
                id="qty"
                type="number"
                min={0.0001}
                step="any"
                value={draft.qty}
                onChange={(event) => onChange({ qty: event.target.value })}
              />
              <p className="mt-1 text-xs text-muted">
                {isKit
                  ? 'Reactions contained in one kit. Stock stays open until those reactions are used.'
                  : `Amount in each bottle or container, in ${selectedItem?.unit || 'catalog unit'}.`}
              </p>
            </div>
            <div>
              <Label htmlFor="unit-display">Unit</Label>
              <Input
                id="unit-display"
                value={isKit ? 'reactions' : (selectedItem?.unit ?? '')}
                readOnly
                placeholder="Select an item first"
                className="bg-surface text-muted"
              />
            </div>
            <div>
              <Label htmlFor="manufacturerLot">Lot number</Label>
              <Input
                id="manufacturerLot"
                value={draft.manufacturerLot}
                onChange={(event) => onChange({ manufacturerLot: event.target.value })}
                maxLength={64}
                placeholder="NA if no lot is printed"
              />
              <p className="mt-1 text-xs text-muted">
                Leave blank to store NA. Same lot can cover many vials. Each vial keeps its vial
                number and its own bottle Lab ID. Each catalog item also has one item Lab ID. A
                master mix lot keeps its own lot Lab ID for allotment.
              </p>
            </div>
            <div>
              <Label htmlFor="internalCode">Internal code</Label>
              <Input
                id="internalCode"
                value={draft.internalCode}
                onChange={(event) => onChange({ internalCode: event.target.value })}
                maxLength={64}
                placeholder="Lab-made code, if any"
              />
            </div>
            <div>
              <Label htmlFor="batchNumber">Batch number</Label>
              <Input
                id="batchNumber"
                value={draft.batchNumber}
                onChange={(event) => onChange({ batchNumber: event.target.value })}
                maxLength={64}
                placeholder="Batch id, if printed separately"
              />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="quantity">Quantity</Label>
              <Input
                id="quantity"
                type="number"
                min={1}
                max={MAX_RECEIVE_QUANTITY}
                step={1}
                value={draft.quantity}
                onChange={(event) => onChange({ quantity: event.target.value })}
              />
              <p className="mt-1 text-xs text-muted">
                {isKit
                  ? 'Number of identical kits. Each kit is received as a separate lot with the next kit number.'
                  : 'Number of identical bottles or containers. Each one is received as a separate vial with the next vial number under this lot.'}
                {Number(draft.qty) > 0 &&
                Number.isInteger(Number(draft.quantity)) &&
                Number(draft.quantity) > 1
                  ? ` Total: ${formatTotalAmount(draft.qty, draft.quantity)} ${selectedItem?.unit ?? ''}.`
                  : ''}
              </p>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="manufacturedOn">Manufacturing date</Label>
              <Input
                id="manufacturedOn"
                type="date"
                value={draft.manufacturedOn}
                onChange={(event) => onChange({ manufacturedOn: event.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="packedOn">Packing date</Label>
              <Input
                id="packedOn"
                type="date"
                value={draft.packedOn}
                onChange={(event) => onChange({ packedOn: event.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="expiryDate">Expiry date</Label>
              <Input
                id="expiryDate"
                type="date"
                value={draft.expiryDate}
                onChange={(event) => onChange({ expiryDate: event.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="openedOn">Opened date</Label>
              <Input
                id="openedOn"
                type="date"
                value={draft.openedOn}
                onChange={(event) => onChange({ openedOn: event.target.value })}
              />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="molecularFormula">Molecular formula</Label>
              <Input
                id="molecularFormula"
                value={draft.molecularFormula}
                onChange={(event) => onChange({ molecularFormula: event.target.value })}
                maxLength={120}
              />
            </div>
            <div>
              <Label htmlFor="molecularWeight">Molecular weight</Label>
              <Input
                id="molecularWeight"
                value={draft.molecularWeight}
                onChange={(event) => onChange({ molecularWeight: event.target.value })}
                maxLength={40}
              />
            </div>
            <div>
              <Label htmlFor="purity">Purity</Label>
              <Input
                id="purity"
                value={draft.purity}
                onChange={(event) => onChange({ purity: event.target.value })}
                maxLength={40}
              />
            </div>
            <div>
              <Label htmlFor="physicalState">Physical state</Label>
              <select
                id="physicalState"
                className={SELECT_CLASS}
                value={draft.physicalState}
                onChange={(event) => onChange({ physicalState: event.target.value })}
              >
                <option value="">Select</option>
                {PHYSICAL_STATES.map((state) => (
                  <option key={state} value={state}>
                    {state}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="packingBox">Packing box</Label>
              <Input
                id="packingBox"
                value={draft.packingBox}
                onChange={(event) => onChange({ packingBox: event.target.value })}
                maxLength={80}
              />
            </div>
            <div>
              <Label htmlFor="storageCondition">Storage condition</Label>
              <Input
                id="storageCondition"
                value={draft.storageCondition}
                onChange={(event) => onChange({ storageCondition: event.target.value })}
                maxLength={160}
                placeholder="e.g. -20°C"
              />
            </div>
            <div>
              <Label htmlFor="storageLocation">Storage location</Label>
              <Input
                id="storageLocation"
                value={draft.storageLocation}
                onChange={(event) => onChange({ storageLocation: event.target.value })}
                maxLength={160}
                placeholder="Freezer, shelf, or box"
              />
            </div>
            <div>
              <Label htmlFor="storageGuideline">Storage guideline</Label>
              <Input
                id="storageGuideline"
                value={draft.storageGuideline}
                onChange={(event) => onChange({ storageGuideline: event.target.value })}
                maxLength={500}
              />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <Label htmlFor="sdsUrl">SDS link</Label>
              <Input
                id="sdsUrl"
                value={draft.sdsUrl}
                onChange={(event) => onChange({ sdsUrl: event.target.value })}
                maxLength={1000}
                placeholder="https://"
              />
            </div>
            <div>
              <Label htmlFor="coaUrl">COA link</Label>
              <Input
                id="coaUrl"
                value={draft.coaUrl}
                onChange={(event) => onChange({ coaUrl: event.target.value })}
                maxLength={1000}
                placeholder="https://"
              />
            </div>
            <div>
              <Label htmlFor="tdsUrl">TDS link</Label>
              <Input
                id="tdsUrl"
                value={draft.tdsUrl}
                onChange={(event) => onChange({ tdsUrl: event.target.value })}
                maxLength={1000}
                placeholder="https://"
              />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <PdfField id="sdsFile" label="SDS PDF" fileName={sdsName} onFile={onSdsFile} />
            <PdfField id="coaFile" label="COA PDF" fileName={coaName} onFile={onCoaFile} />
            <PdfField id="tdsFile" label="TDS PDF" fileName={tdsName} onFile={onTdsFile} />
          </div>
          {isKit ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium">Kit components</p>
                  <p className="text-xs text-muted">
                    Each component keeps its own MKU ID, REF ID, catalogue ID, lot, and batch.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    onChange({ kitComponents: [...draft.kitComponents, emptyKitComponent()] })
                  }
                >
                  Add component
                </Button>
              </div>
              {draft.kitComponents.map((component, index) => (
                <div key={index} className="space-y-3 rounded border border-border p-3">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-medium">Component {index + 1}</p>
                    {draft.kitComponents.length > 1 ? (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() =>
                          onChange({
                            kitComponents: draft.kitComponents.filter(
                              (_, rowIndex) => rowIndex !== index,
                            ),
                          })
                        }
                      >
                        Remove
                      </Button>
                    ) : null}
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <ComponentField
                      label="Name"
                      value={component.name}
                      onChange={(name) =>
                        onChange({
                          kitComponents: draft.kitComponents.map((row, rowIndex) =>
                            rowIndex === index ? { ...row, name } : row,
                          ),
                        })
                      }
                    />
                    <ComponentField
                      label="MKU ID"
                      value={component.mkuId}
                      onChange={(mkuId) =>
                        onChange({
                          kitComponents: draft.kitComponents.map((row, rowIndex) =>
                            rowIndex === index ? { ...row, mkuId } : row,
                          ),
                        })
                      }
                    />
                    <ComponentField
                      label="REF ID"
                      value={component.refId}
                      onChange={(refId) =>
                        onChange({
                          kitComponents: draft.kitComponents.map((row, rowIndex) =>
                            rowIndex === index ? { ...row, refId } : row,
                          ),
                        })
                      }
                    />
                    <ComponentField
                      label="Catalogue ID"
                      value={component.catalogueId}
                      onChange={(catalogueId) =>
                        onChange({
                          kitComponents: draft.kitComponents.map((row, rowIndex) =>
                            rowIndex === index ? { ...row, catalogueId } : row,
                          ),
                        })
                      }
                    />
                    <ComponentField
                      label="Lot number"
                      value={component.lotNumber}
                      onChange={(lotNumber) =>
                        onChange({
                          kitComponents: draft.kitComponents.map((row, rowIndex) =>
                            rowIndex === index ? { ...row, lotNumber } : row,
                          ),
                        })
                      }
                    />
                    <ComponentField
                      label="Batch number"
                      value={component.batchNumber}
                      onChange={(batchNumber) =>
                        onChange({
                          kitComponents: draft.kitComponents.map((row, rowIndex) =>
                            rowIndex === index ? { ...row, batchNumber } : row,
                          ),
                        })
                      }
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : null}
          <div>
            <Label htmlFor="qtyChips">Kiosk qty chips (optional)</Label>
            <Input
              id="qtyChips"
              value={draft.qtyChips}
              onChange={(event) => onChange({ qtyChips: event.target.value })}
              placeholder={
                selectedItem?.defaultQtyChips.length
                  ? formatQtyChips(selectedItem.defaultQtyChips)
                  : '0.1, 0.5, 1'
              }
            />
          </div>
        </>
      )}

      <div>
        <Label htmlFor="notes">Notes</Label>
        <Input
          id="notes"
          value={draft.notes}
          onChange={(event) => onChange({ notes: event.target.value })}
        />
      </div>
    </div>
  );
}

function PdfField({
  id,
  label,
  fileName,
  onFile,
}: {
  id: string;
  label: string;
  fileName: string;
  onFile: (file: File | null) => void;
}) {
  return (
    <div>
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type="file"
        accept="application/pdf,.pdf"
        onChange={(event) => onFile(event.target.files?.[0] ?? null)}
      />
      <p className="mt-1 text-xs text-muted">{fileName || 'Optional PDF'}</p>
    </div>
  );
}

function ComponentField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <Label>{label}</Label>
      <Input value={value} onChange={(event) => onChange(event.target.value)} maxLength={160} />
    </div>
  );
}

function StepReview({
  draft,
  category,
  item,
  roomName,
  locationLabel,
  sdsName,
  coaName,
  tdsName,
}: {
  draft: ReceiveJourneyDraft;
  category: InventoryCategory | null;
  item: InventoryCatalogItem | null;
  roomName: string;
  locationLabel: string;
  sdsName: string;
  coaName: string;
  tdsName: string;
}) {
  const isBox = category?.deductionMode === 'box';
  const isKit = isKitCategory(category);
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-medium">Confirm receive</h2>
        <p className="mt-1 text-sm text-muted">
          Stock will attach to <span className="text-foreground">{roomName}</span>. Usage is
          recorded by scanning that usage area QR.
        </p>
      </div>
      <dl className="grid gap-2 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-xs uppercase tracking-wide text-muted">Usage area</dt>
          <dd>{roomName}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-muted">Shelf</dt>
          <dd>{locationLabel}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-muted">Category</dt>
          <dd>{category?.name ?? '—'}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-muted">Item</dt>
          <dd>{item ? formatCatalogItemLabel(item, { withUnit: true }) : '—'}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-muted">Catalogue no.</dt>
          <dd>{draft.catalogNumber.trim() || '—'}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-muted">Brand</dt>
          <dd>{draft.brandName.trim() || '—'}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-muted">CAS</dt>
          <dd>{draft.casNumber.trim() || '—'}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-muted">Purchase date</dt>
          <dd>{draft.purchaseDate || '—'}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase tracking-wide text-muted">Supplier</dt>
          <dd>
            {draft.supplierName || '—'} ({draft.supplierType})
          </dd>
        </div>
        {isBox ? (
          <>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted">Packs</dt>
              <dd>{draft.boxes || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted">Size</dt>
              <dd>
                {draft.sizeLabel || '—'}
                {draft.manufacturer ? ` · ${draft.manufacturer}` : ''}
              </dd>
            </div>
          </>
        ) : (
          <>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted">
                {isKit ? 'Reactions per kit' : 'Amount per item'}
              </dt>
              <dd>
                {draft.qty || '—'} {isKit ? 'reactions' : (item?.unit ?? '')}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted">Lot number</dt>
              <dd>{draft.manufacturerLot.trim() || 'NA'}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted">Internal code</dt>
              <dd>{draft.internalCode.trim() || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted">Batch number</dt>
              <dd>{draft.batchNumber.trim() || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted">Manufacturing date</dt>
              <dd>{draft.manufacturedOn || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted">Packing date</dt>
              <dd>{draft.packedOn || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted">Expiry date</dt>
              <dd>{draft.expiryDate || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted">Physical state</dt>
              <dd>{draft.physicalState || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted">Storage</dt>
              <dd>
                {[draft.storageCondition, draft.storageLocation, draft.packingBox]
                  .map((value) => value.trim())
                  .filter(Boolean)
                  .join(' · ') || '—'}
              </dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted">Documents</dt>
              <dd>
                {[
                  sdsName && `SDS ${sdsName}`,
                  coaName && `COA ${coaName}`,
                  tdsName && `TDS ${tdsName}`,
                ]
                  .filter(Boolean)
                  .join(' · ') || '—'}
              </dd>
            </div>
            {isKit ? (
              <div className="sm:col-span-2">
                <dt className="text-xs uppercase tracking-wide text-muted">Components</dt>
                <dd>
                  {draft.kitComponents
                    .map((component) =>
                      [
                        component.name,
                        component.mkuId,
                        component.refId,
                        component.catalogueId,
                        component.lotNumber,
                      ]
                        .map((value) => value.trim())
                        .filter(Boolean)
                        .join(' · '),
                    )
                    .join('; ') || '—'}
                </dd>
              </div>
            ) : null}
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted">Quantity</dt>
              <dd>{draft.quantity}</dd>
            </div>
            <div>
              <dt className="text-xs uppercase tracking-wide text-muted">Total amount</dt>
              <dd>
                {formatTotalAmount(draft.qty, draft.quantity)}{' '}
                {isKit ? 'reactions' : (item?.unit ?? '')}
              </dd>
            </div>
          </>
        )}
        <div>
          <dt className="text-xs uppercase tracking-wide text-muted">Total cost</dt>
          <dd>{draft.totalCost || '0'}</dd>
        </div>
      </dl>
    </div>
  );
}
