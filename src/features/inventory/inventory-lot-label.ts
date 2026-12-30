export function formatInventoryVialLabel(row: {
  labId?: string | null;
  lotCode?: string | null;
  manufacturerLot?: string | null;
  lotSeq?: number | null;
}): string {
  const labId = (row.labId || row.lotCode || '').trim();
  const manufacturerLot = (row.manufacturerLot || '').trim();
  const vial = row.lotSeq && row.lotSeq > 0 ? `Vial ${row.lotSeq}` : '';
  return [labId, manufacturerLot ? `Lot ${manufacturerLot}` : 'Lot not recorded', vial]
    .filter(Boolean)
    .join(' · ');
}
