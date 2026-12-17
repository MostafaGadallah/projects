export interface TimelineItem {
  status: string;
  note?: string | null;
  timestamp: string;
  actor?: string | null;
}

export interface StatusHistoryRow {
  newStatus?: string | null;
  createdAt?: string | Date | null;
  previousStatus?: string | null;
  note?: string | null;
  changedBy?: { name?: string | null } | null;
}

const isKnown = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0;

/**
 * The API returns Prisma status-history rows ({newStatus, createdAt}), while the
 * timeline renders {status, timestamp}. Rows are mapped once, here, so no screen
 * has to guess the shape.
 */
export function toTimelineItems(rows: unknown): TimelineItem[] {
  if (!Array.isArray(rows)) return [];

  const items: TimelineItem[] = [];
  for (const row of rows as StatusHistoryRow[]) {
    if (!row || !isKnown(row.newStatus) || !row.createdAt) continue;
    items.push({
      status: row.newStatus,
      timestamp: new Date(row.createdAt).toISOString(),
      note: isKnown(row.note) ? row.note : null,
      actor: isKnown(row.changedBy?.name) ? (row.changedBy!.name as string) : null,
    });
  }
  return items;
}

/** Adds a `timeline` array to a delivery payload without mutating the original. */
export function withTimeline<T extends { statusHistory?: unknown }>(delivery: T) {
  return { ...delivery, timeline: toTimelineItems(delivery?.statusHistory) };
}

/** Wraps a `{success, data}` API envelope and maps a single delivery inside it. */
export function mapDeliveryResponse<T extends { data?: any }>(payload: T): T & { data: any } {
  const data = payload?.data;
  if (!data || Array.isArray(data)) return payload as T & { data: any };
  return { ...payload, data: withTimeline(data) };
}
