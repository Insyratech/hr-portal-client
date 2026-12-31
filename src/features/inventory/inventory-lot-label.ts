import { displayManufacturerLot } from '@/features/inventory/inventory-lot-display';

export function formatInventoryVialLabel(row: {
  labId?: string | null;
  lotCode?: string | null;
  manufacturerLot?: string | null;
  lotSeq?: number | null;
}): string {
  const labId = (row.labId || row.lotCode || '').trim();
  const manufacturerLot = displayManufacturerLot(row.manufacturerLot);
  const vial = row.lotSeq && row.lotSeq > 0 ? `Vial ${row.lotSeq}` : '';
  return [labId, `Lot ${manufacturerLot}`, vial]
    .filter(Boolean)
    .join(' · ');
}
