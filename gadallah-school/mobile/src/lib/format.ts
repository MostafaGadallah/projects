const MONTHS = [
  'يناير',
  'فبراير',
  'مارس',
  'أبريل',
  'مايو',
  'يونيو',
  'يوليو',
  'أغسطس',
  'سبتمبر',
  'أكتوبر',
  'نوفمبر',
  'ديسمبر'
];
const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];

// The currency the school bills in, written the way a parent reads it.
const CURRENCY_LABELS: Record<string, string> = { EGP: 'ج.م' };

function pad(value: number) {
  return value < 10 ? `0${value}` : String(value);
}

function withThousands(value: string) {
  const [whole, fraction] = value.split('.');
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return fraction ? `${grouped}.${fraction}` : grouped;
}

export function money(amount: number | undefined | null, currency = 'EGP') {
  if (amount === undefined || amount === null) return '-';
  const rounded = Math.round(amount * 100) / 100;
  const text = withThousands(rounded.toFixed(Number.isInteger(rounded) ? 0 : 2));
  return `${text} ${CURRENCY_LABELS[currency] ?? currency}`;
}

export function moneyFromCents(cents: number | undefined | null, currency = 'EGP') {
  if (cents === undefined || cents === null) return '-';
  return money(cents / 100, currency);
}

export function parseMoneyToCents(input: string): number | null {
  const cleaned = input.replace(/[^0-9.]/g, '');
  if (!cleaned) return null;
  const value = Number(cleaned);
  if (!Number.isFinite(value) || value <= 0) return null;
  return Math.round(value * 100);
}

export function dateLabel(iso: string | null | undefined) {
  if (!iso) return '-';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return String(iso);
  return `${DAYS[date.getDay()]} ${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

export function shortDate(iso: string | null | undefined) {
  if (!iso) return '-';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return String(iso);
  return `${date.getDate()} ${MONTHS[date.getMonth()]}`;
}

export function timeLabel(iso: string | null | undefined) {
  if (!iso) return '-';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return String(iso);
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

// Two times or two numbers in one phrase carry their own words. A bare
// "07:30 لـ 14:00" comes out with the two ends swapped under right-to-left
// layout, while "من ... إلى ..." holds them in place.
export function rangeText(from: string, to: string) {
  return `من ${from} إلى ${to}`;
}

export function timeRange(opens: string | null | undefined, closes: string | null | undefined) {
  return rangeText(timeLabel(opens), timeLabel(closes));
}

export function dateTimeLabel(iso: string | null | undefined) {
  if (!iso) return '-';
  return `${shortDate(iso)} ${timeLabel(iso)}`;
}

export function todayISO() {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function isoDayOffset(offset: number) {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// Combines a YYYY-MM-DD date and an HH:MM time, both in the phone's own
// timezone, into the ISO string the API stores.
export function toISOString(date: string, time: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date.trim());
  const clock = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  if (!match || !clock) return null;
  const value = new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
    Number(clock[1]),
    Number(clock[2]),
    0,
    0
  );
  if (Number.isNaN(value.getTime())) return null;
  return value.toISOString();
}

export function timeInputValue(iso: string) {
  return timeLabel(iso);
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}
