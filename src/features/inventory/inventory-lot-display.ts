export function displayManufacturerLot(value: string | null | undefined): string {
  const lot = (value ?? '').trim().replace(/\s+/g, ' ');
  if (!lot) return 'NA';
  const key = lot.toUpperCase();
  if (key === 'NA' || key === 'N/A' || key === 'INTERNAL' || /^INTERNAL-\d+$/.test(key)) {
    return 'NA';
  }
  return lot;
}

export function displayInternalCode(value: string | null | undefined): string {
  return (value ?? '').trim() || '—';
}
