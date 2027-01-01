export function isMasterMixLotName(name: string): boolean {
  const value = name.trim();
  if (!value || /\bbuffer\b/i.test(value)) return false;
  return /master\s*mix/i.test(value);
}
