export function inventoryItemPath(catalogItemId: string): string {
  return `/inventory/items/${encodeURIComponent(catalogItemId)}`;
}

export function inventoryItemLotPath(catalogItemId: string, manufacturerLot: string): string {
  return `${inventoryItemPath(catalogItemId)}/lot?lot=${encodeURIComponent(manufacturerLot)}`;
}
