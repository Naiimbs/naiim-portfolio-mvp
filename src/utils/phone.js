/** Returns the number without separators, or null when it is not 8 to 15 digits. Mirrors `normalizePhone` in the resource-ingest function. */
export function normalizePhone(value) {
  const compact = String(value || '').replace(/[\s().\-/]/g, '').replace(/^00/, '+');
  return /^\+?\d{8,15}$/.test(compact) ? compact : null;
}
