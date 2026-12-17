/**
 * JSON columns.
 *
 * SQLite has no Json column type, so documents are stored as text. These two
 * helpers are the only place that knows it: switch to a Json column later and
 * they become pass-throughs.
 */
export function toJsonColumn(value: unknown): string {
  return JSON.stringify(value ?? null);
}

export function fromJsonColumn<T>(value: string | null | undefined): T | null {
  if (value === null || value === undefined || value === '') return null;
  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}
