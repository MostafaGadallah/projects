export interface StatusStyle {
  background: string;
  text: string;
}

const STATUS_STYLES: Record<string, StatusStyle> = {
  PENDING: { background: '#FEF3C7', text: '#92400E' },
  CONFIRMED: { background: '#DBEAFE', text: '#1E40AF' },
  ASSIGNED: { background: '#E0E7FF', text: '#3730A3' },
  PICKED_UP: { background: '#F3E8FF', text: '#6B21A8' },
  IN_TRANSIT: { background: '#DDD6FE', text: '#5B21B6' },
  OUT_FOR_DELIVERY: { background: '#E0F2FE', text: '#075985' },
  DELIVERED: { background: '#D1FAE5', text: '#065F46' },
  CANCELLED: { background: '#FEE2E2', text: '#991B1B' },
  FAILED: { background: '#FEE2E2', text: '#7F1D1D' },
  UNKNOWN: { background: '#F3F4F6', text: '#4B5563' },
};

export const UNKNOWN_STATUS_STYLE: StatusStyle = STATUS_STYLES.UNKNOWN;

/** A missing or unexpected status must still render, never throw. */
export function statusLabel(status: unknown): string {
  if (typeof status !== 'string' || status.trim().length === 0) return 'Unknown';
  return status.replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase());
}

export function statusStyle(status: unknown): StatusStyle {
  if (typeof status !== 'string') return UNKNOWN_STATUS_STYLE;
  return STATUS_STYLES[status] ?? UNKNOWN_STATUS_STYLE;
}
