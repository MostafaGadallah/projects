import { describe, it, expect } from 'vitest';
import {
  localDayStart,
  localDayWindow,
  localDayWindowFor,
  timezoneOffsetMs,
} from '../../src/shared/utils/gym-day.js';

const CAIRO = 'Africa/Cairo';

describe('the gym day', () => {
  it('starts at local midnight, not UTC midnight', () => {
    // 23:30 UTC on 1 July is 02:30 on 2 July in Cairo (UTC+3 in summer).
    const instant = new Date('2026-07-01T23:30:00.000Z');
    expect(localDayStart(instant, CAIRO).toISOString()).toBe('2026-07-01T21:00:00.000Z');
  });

  it('uses the winter offset in winter', () => {
    // Cairo is UTC+2 in December, so local midnight is 22:00 UTC the day before.
    const instant = new Date('2026-12-12T01:00:00.000Z');
    expect(localDayStart(instant, CAIRO).toISOString()).toBe('2026-12-11T22:00:00.000Z');
  });

  it('gives a window that covers exactly one local day', () => {
    const window = localDayWindow(new Date('2026-12-12T09:00:00.000Z'), CAIRO);
    expect(window.end.getTime() - window.start.getTime()).toBe(24 * 60 * 60 * 1000);
    expect(window.start.toISOString()).toBe('2026-12-11T22:00:00.000Z');
  });

  it('follows a day whose clock changes length', () => {
    // Egypt puts the clocks back on the last Thursday of October, so 29 October
    // 2026 is 25 hours long. A window of start + 24 hours ended an hour early
    // and left the last local hour outside its own day.
    const long = localDayWindowFor('2026-10-29', CAIRO);
    expect(long.end.getTime() - long.start.getTime()).toBe(25 * 60 * 60 * 1000);

    // A normal winter day is still 24.
    const normal = localDayWindowFor('2026-12-01', CAIRO);
    expect(normal.end.getTime() - normal.start.getTime()).toBe(24 * 60 * 60 * 1000);
  });

  it('reads a date string as that local day', () => {
    const window = localDayWindowFor('2026-12-12', CAIRO);
    expect(window.start.toISOString()).toBe('2026-12-11T22:00:00.000Z');
    expect(window.end.toISOString()).toBe('2026-12-12T22:00:00.000Z');
  });

  it('reports the offset it is using', () => {
    expect(timezoneOffsetMs(new Date('2026-07-01T12:00:00.000Z'), CAIRO)).toBe(3 * 60 * 60 * 1000);
    expect(timezoneOffsetMs(new Date('2026-12-01T12:00:00.000Z'), CAIRO)).toBe(2 * 60 * 60 * 1000);
  });
});
