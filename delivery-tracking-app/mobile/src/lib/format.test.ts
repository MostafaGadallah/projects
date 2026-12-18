import { formatDate, formatDateTime, formatMoney, formatRelative } from './format';

describe('formatDate', () => {
  it('uses one short date format', () => {
    expect(formatDate('2026-12-17T13:43:00.000Z')).toBe('17 Dec 2026');
  });

  it('returns a dash for missing values', () => {
    expect(formatDate(undefined)).toBe('-');
    expect(formatDate('not a date')).toBe('-');
  });
});

describe('formatDateTime', () => {
  it('uses one date-and-time format in 24-hour time', () => {
    expect(formatDateTime('2026-12-17T13:43:00.000Z')).toBe('17 Dec, 13:43');
  });
});

describe('formatRelative', () => {
  const now = new Date('2026-12-17T13:43:00.000Z').getTime();

  it('describes recent moments as elapsed time', () => {
    expect(formatRelative('2026-12-17T13:42:40.000Z', now)).toBe('just now');
    expect(formatRelative('2026-12-17T13:31:00.000Z', now)).toBe('12 min ago');
    expect(formatRelative('2026-12-17T09:43:00.000Z', now)).toBe('4 h ago');
  });

  it('falls back to the shared date-time format after a day', () => {
    expect(formatRelative('2026-12-14T09:00:00.000Z', now)).toBe('14 Dec, 09:00');
  });
});

describe('formatMoney', () => {
  it('quotes Egyptian pounds, never dollars', () => {
    expect(formatMoney(120)).toBe('EGP 120.00');
    expect(formatMoney('15.5')).toBe('EGP 15.50');
    expect(formatMoney(120)).not.toContain('$');
  });

  it('returns a dash for a missing amount', () => {
    expect(formatMoney(null)).toBe('-');
    expect(formatMoney('abc')).toBe('-');
  });
});
