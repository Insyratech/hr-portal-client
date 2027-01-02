export const SELECT_CLASS =
  'h-10 w-full rounded border border-border bg-background px-3 text-sm';

/** Units for Inside lab Manual protocol component rows (wireframe). */
export const MANUAL_PROTOCOL_UNITS = ['mg', 'g', 'ul', 'ml', 'l'] as const;
export type ManualProtocolUnit = (typeof MANUAL_PROTOCOL_UNITS)[number];

function normalizeLotUnit(value: string): string {
  return value.trim().toLowerCase().replaceAll('µ', 'u').replaceAll('μ', 'u');
}

/** Units an inventory manager can choose when correcting a lot unit. */
export function lotAdjustUnitChoices(currentUnit: string): string[] {
  const current = normalizeLotUnit(currentUnit);
  if ((MANUAL_PROTOCOL_UNITS as readonly string[]).includes(current)) {
    return [...MANUAL_PROTOCOL_UNITS];
  }
  const trimmed = currentUnit.trim();
  return trimmed ? [trimmed] : [];
}

/** Client-only work-type value that opens the Manual R&D form. */
export const MANUAL_WORK_TYPE_VALUE = '__manual__';

export const LOCATION_TYPES: readonly { value: string; label: string }[] = [
  { value: 'stock_room', label: 'Stock room' },
  { value: 'store', label: 'Store' },
  { value: 'bench', label: 'Bench' },
  { value: 'freezer', label: 'Freezer' },
  { value: 'other', label: 'Other' },
];

export const ALERT_MODES: readonly { value: string; label: string }[] = [
  { value: 'reorder', label: 'Reorder qty' },
  { value: 'velocity', label: 'Usage velocity (days left)' },
  { value: 'both', label: 'Both' },
];

export function slugifyLocationType(label: string): string {
  return label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
}

export function humanizeLocationType(value: string): string {
  const preset = LOCATION_TYPES.find((item) => item.value === value);
  if (preset) return preset.label;
  return value
    .split('_')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function parseQtyChipsInput(raw: string): number[] {
  return raw
    .split(/[,;\s]+/)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => Number(part))
    .filter((value) => Number.isFinite(value) && value > 0);
}

export function formatQtyChips(chips: number[]): string {
  return chips.join(', ');
}

/**
 * Plastic-ware hierarchy: Case → Pack → Unit.
 * Portal receive/issue/adjust counts Packs only (not single units).
 * Internal API still uses deductionMode "box" / boxesOnHand field names.
 */
export const PLASTIC_PACK_LABEL = 'Pack';
export const PLASTIC_PACK_LABEL_PLURAL = 'Packs';

export function formatDeductionModeLabel(mode: 'measured' | 'box'): string {
  return mode === 'box' ? PLASTIC_PACK_LABEL : 'Measured';
}

/** Normalize stored unit for display (legacy "box" → pack). */
export function formatPlasticUnitLabel(unit?: string | null): string {
  const raw = (unit ?? '').trim();
  if (!raw) return PLASTIC_PACK_LABEL.toLowerCase();
  const key = raw.toLowerCase();
  if (key === 'box' || key === 'boxes') return PLASTIC_PACK_LABEL.toLowerCase();
  return raw;
}

/** Name + catalogue number for lists/dropdowns. Empty number → name only. */
export function formatCatalogItemLabel(
  item: { name: string; catalogNumber?: string | null; categoryName?: string; unit?: string },
  opts?: { withCategory?: boolean; withUnit?: boolean },
): string {
  const number = (item.catalogNumber ?? '').trim();
  const base = number ? `${item.name} (${number})` : item.name;
  const extras: string[] = [];
  if (opts?.withCategory && item.categoryName) extras.push(item.categoryName);
  if (opts?.withUnit && item.unit) extras.push(item.unit);
  if (extras.length === 0) return base;
  return `${base} · ${extras.join(' · ')}`;
}
