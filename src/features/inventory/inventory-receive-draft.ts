/** Local draft for the unified inventory receive journey. Survives refresh until dismissed. */

export const MAX_RECEIVE_QUANTITY = 100;

export const RECEIVE_JOURNEY_DRAFT_KEY = 'inventory-receive-journey-draft-v3';

export type ReceiveJourneyStep = 1 | 2 | 3;

export type ReceiveKitComponentDraft = {
  name: string;
  mkuId: string;
  refId: string;
  catalogueId: string;
  lotNumber: string;
  batchNumber: string;
};

export type ReceiveJourneyDraft = {
  step: ReceiveJourneyStep;
  centralQrId: string;
  categoryId: string;
  locationId: string;
  catalogItemId: string;
  /** Copied from catalog on select; editable before confirm (writes back to catalog). */
  brandName: string;
  catalogNumber: string;
  casNumber: string;
  purchaseDate: string;
  supplierName: string;
  supplierType: 'external' | 'internal';
  qty: string;
  quantity: string;
  manufacturerLot: string;
  internalCode: string;
  batchNumber: string;
  manufacturedOn: string;
  packedOn: string;
  molecularFormula: string;
  molecularWeight: string;
  purity: string;
  physicalState: string;
  packingBox: string;
  storageCondition: string;
  storageLocation: string;
  storageGuideline: string;
  sdsUrl: string;
  coaUrl: string;
  tdsUrl: string;
  kitComponents: ReceiveKitComponentDraft[];
  totalCost: string;
  expiryDate: string;
  openedOn: string;
  qtyChips: string;
  notes: string;
  manufacturer: string;
  sizeLabel: string;
  boxes: string;
};

export function emptyKitComponent(): ReceiveKitComponentDraft {
  return {
    name: '',
    mkuId: '',
    refId: '',
    catalogueId: '',
    lotNumber: '',
    batchNumber: '',
  };
}

export function emptyReceiveJourneyDraft(purchaseDate = ''): ReceiveJourneyDraft {
  return {
    step: 1,
    centralQrId: '',
    categoryId: '',
    locationId: '',
    catalogItemId: '',
    brandName: '',
    catalogNumber: '',
    casNumber: '',
    purchaseDate,
    supplierName: '',
    supplierType: 'external',
    qty: '',
    quantity: '1',
    manufacturerLot: '',
    internalCode: '',
    batchNumber: '',
    manufacturedOn: '',
    packedOn: '',
    molecularFormula: '',
    molecularWeight: '',
    purity: '',
    physicalState: '',
    packingBox: '',
    storageCondition: '',
    storageLocation: '',
    storageGuideline: '',
    sdsUrl: '',
    coaUrl: '',
    tdsUrl: '',
    kitComponents: [emptyKitComponent()],
    totalCost: '0',
    expiryDate: '',
    openedOn: '',
    qtyChips: '',
    notes: '',
    manufacturer: '',
    sizeLabel: '',
    boxes: '',
  };
}

function asKitComponents(value: unknown): ReceiveKitComponentDraft[] {
  if (!Array.isArray(value) || value.length === 0) return [emptyKitComponent()];
  return value.map((row) => {
    const item = row && typeof row === 'object' ? (row as Partial<ReceiveKitComponentDraft>) : {};
    return {
      name: typeof item.name === 'string' ? item.name : '',
      mkuId: typeof item.mkuId === 'string' ? item.mkuId : '',
      refId: typeof item.refId === 'string' ? item.refId : '',
      catalogueId: typeof item.catalogueId === 'string' ? item.catalogueId : '',
      lotNumber: typeof item.lotNumber === 'string' ? item.lotNumber : '',
      batchNumber: typeof item.batchNumber === 'string' ? item.batchNumber : '',
    };
  });
}

export function loadReceiveJourneyDraft(): ReceiveJourneyDraft | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(RECEIVE_JOURNEY_DRAFT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ReceiveJourneyDraft>;
    if (!parsed || typeof parsed !== 'object') return null;
    const base = emptyReceiveJourneyDraft();
    return {
      ...base,
      ...parsed,
      quantity: typeof parsed.quantity === 'string' ? parsed.quantity : '1',
      step: parsed.step === 2 || parsed.step === 3 ? parsed.step : 1,
      supplierType: parsed.supplierType === 'internal' ? 'internal' : 'external',
      sdsUrl: typeof parsed.sdsUrl === 'string' ? parsed.sdsUrl : '',
      coaUrl: typeof parsed.coaUrl === 'string' ? parsed.coaUrl : '',
      tdsUrl: typeof parsed.tdsUrl === 'string' ? parsed.tdsUrl : '',
      kitComponents: asKitComponents(parsed.kitComponents),
    };
  } catch {
    return null;
  }
}

export function saveReceiveJourneyDraft(draft: ReceiveJourneyDraft): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(RECEIVE_JOURNEY_DRAFT_KEY, JSON.stringify(draft));
  } catch {
    // Quota / private mode — journey still works in-memory.
  }
}

export function clearReceiveJourneyDraft(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(RECEIVE_JOURNEY_DRAFT_KEY);
  } catch {
    // ignore
  }
}
