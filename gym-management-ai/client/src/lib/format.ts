/**
 * Formatting helpers. Money arrives from the API as integer cents, dates as ISO
 * strings; both are rendered here so every screen shows them the same way.
 */

const wholeMoney = new Intl.NumberFormat('en-EG', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const exactMoney = new Intl.NumberFormat('en-EG', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** 45000 -> "EGP 450" and 45550 -> "EGP 455.50". */
export function formatMoney(cents: number): string {
  const sign = cents < 0 ? '-' : '';
  const amount = Math.abs(cents);
  const formatted =
    amount % 100 === 0 ? wholeMoney.format(amount / 100) : exactMoney.format(amount / 100);
  return `${sign}EGP ${formatted}`;
}

const dateFormatter = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

const timeFormatter = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return dateFormatter.format(date);
}

export function formatTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return timeFormatter.format(date);
}

export function formatDateTime(iso: string): string {
  return `${formatDate(iso)}, ${formatTime(iso)}`;
}

/** Local calendar day as YYYY-MM-DD, for date inputs and the check-in filter. */
export function toDayInput(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${year}-${month}-${day}`;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Whole days from today until the given date; negative when it has passed. */
export function daysUntil(iso: string, now: Date = new Date()): number {
  const target = new Date(iso);
  if (Number.isNaN(target.getTime())) return 0;
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfTarget = new Date(
    target.getFullYear(),
    target.getMonth(),
    target.getDate()
  ).getTime();
  return Math.round((startOfTarget - startOfToday) / DAY_MS);
}

export function plural(count: number, singular: string, pluralForm?: string): string {
  return count === 1 ? singular : (pluralForm ?? `${singular}s`);
}

export function shortId(id: string): string {
  return id.slice(0, 8);
}

/** "WEIGHT_LOSS" -> "Weight loss" */
export function humanize(value: string): string {
  const lower = value.toLowerCase().replace(/_/g, ' ');
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}

export function initials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.charAt(0) ?? '';
  const last = parts.length > 1 ? parts[parts.length - 1]?.charAt(0) ?? '' : '';
  return `${first}${last}`.toUpperCase() || '?';
}

export type Tone = 'neutral' | 'positive' | 'warning' | 'danger' | 'brand';

/** One place that decides what colour a status is, so screens agree. */
export function statusTone(status: string): Tone {
  switch (status) {
    case 'ACTIVE':
    case 'PAID':
    case 'APPROVED':
      return 'positive';
    case 'PENDING':
    case 'FROZEN':
    case 'PAUSED':
    case 'DRAFT':
      return 'warning';
    case 'CANCELLED':
    case 'EXPIRED':
    case 'REFUNDED':
    case 'REJECTED':
      return 'danger';
    case 'COMPLETED':
      return 'brand';
    default:
      return 'neutral';
  }
}
