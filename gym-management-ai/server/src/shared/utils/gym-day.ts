/**
 * The gym's day, not UTC's.
 *
 * "Today" at a front desk means today where the gym is. Counting in UTC made a
 * check-in at 00:30 in Cairo belong to the previous day, which let the same
 * member check in twice inside one local day and made the dashboard's "today"
 * number flip at 2 AM.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

/** Milliseconds the timezone is ahead of UTC at that instant. */
export function timezoneOffsetMs(date: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(date);

  const value = (type: string): number => Number(parts.find((part) => part.type === type)?.value);

  const asUtc = Date.UTC(
    value('year'),
    value('month') - 1,
    value('day'),
    value('hour') % 24,
    value('minute'),
    value('second')
  );

  return asUtc - date.getTime();
}

/** The instant local midnight began on the day `date` falls in. */
export function localDayStart(date: Date, timeZone: string): Date {
  const offset = timezoneOffsetMs(date, timeZone);
  const shifted = new Date(date.getTime() + offset);
  const midnight = Date.UTC(
    shifted.getUTCFullYear(),
    shifted.getUTCMonth(),
    shifted.getUTCDate()
  );
  return new Date(midnight - offset);
}

/** The local midnight that ends the day starting at `start`. */
function nextLocalMidnight(start: Date, timeZone: string): Date {
  // Not start + 24 hours: a day whose UTC offset changes is 23 or 25 hours
  // long, and a fixed 24 left the last local hour of a 25-hour day outside its
  // own window, so a check-in in that hour counted as a new day. Going a day
  // and an hour forward and taking that local midnight covers both lengths.
  return localDayStart(new Date(start.getTime() + DAY_MS + 60 * 60 * 1000), timeZone);
}

/** [start, end) of the local day `date` falls in, and of the day `date` names. */
export function localDayWindow(date: Date, timeZone: string): { start: Date; end: Date } {
  const start = localDayStart(date, timeZone);
  return { start, end: nextLocalMidnight(start, timeZone) };
}

/** The local day named by a YYYY-MM-DD string, as a [start, end) window. */
export function localDayWindowFor(dateString: string, timeZone: string): { start: Date; end: Date } {
  const start = localDayStart(new Date(`${dateString}T12:00:00.000Z`), timeZone);
  return { start, end: nextLocalMidnight(start, timeZone) };
}

/** A clock time as the gym reads it: 07:30 UTC is 09:30 in Cairo in winter. */
export function localTimeLabel(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

/** The calendar date at the gym, as YYYY-MM-DD. */
export function localDateLabel(date: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const value = (type: string): string => parts.find((part) => part.type === type)?.value ?? '';
  return `${value('year')}-${value('month')}-${value('day')}`;
}

export function daysBefore(date: Date, days: number): Date {
  return new Date(date.getTime() - days * DAY_MS);
}
