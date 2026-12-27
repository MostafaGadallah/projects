import { describe, it, expect, afterEach, vi } from 'vitest';
import { toISODate, getTodayISOString, formatDateDisplay, formatMonthYearDisplay } from '../src/utils/dates';

// The device timezone is not UTC here, which is the whole point: toISOString()
// reports the UTC date, so an expense added just after midnight was filed under
// the day before, and on the first of a month under the previous month.

describe('toISODate', () => {
  it('reports the local calendar date of a date built from local parts', () => {
    expect(toISODate(new Date(2026, 0, 1, 0, 30))).toBe('2026-01-01');
    expect(toISODate(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31');
    expect(toISODate(new Date(2026, 8, 5, 12, 0))).toBe('2026-09-05');
  });
});

describe('getTodayISOString', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('is today after midnight, not yesterday', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 0, 1, 0, 30));
    expect(getTodayISOString()).toBe('2026-01-01');
  });

  it('is the last day of the month at 23:59 on that day', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 0, 31, 23, 59));
    expect(getTodayISOString()).toBe('2026-01-31');
  });
});

describe('formatDateDisplay', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('says Today and Yesterday around midnight', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 0, 1, 0, 30));
    expect(formatDateDisplay('2026-01-01')).toBe('Today');
    expect(formatDateDisplay('2025-12-31')).toBe('Yesterday');
  });

  it('writes any other date out in full and leaves junk alone', () => {
    expect(formatDateDisplay('2026-03-14')).toBe('Mar 14, 2026');
    expect(formatDateDisplay('not a date')).toBe('not a date');
    expect(formatDateDisplay('')).toBe('');
  });
});

describe('formatMonthYearDisplay', () => {
  it('names the month and the year', () => {
    expect(formatMonthYearDisplay('2026-01')).toBe('January 2026');
    expect(formatMonthYearDisplay('2025-12')).toBe('December 2025');
  });
});
