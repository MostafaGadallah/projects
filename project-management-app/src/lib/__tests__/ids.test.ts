import { describe, it, expect, afterEach, vi } from 'vitest';
import { createId } from '../ids';

describe('createId', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('keeps the prefix it was given', () => {
    expect(createId('tsk')).toMatch(/^tsk-\d+-\d+$/);
    expect(createId('col-prj-1')).toMatch(/^col-prj-1-\d+-\d+$/);
  });

  it('gives two records created in the same millisecond different ids', () => {
    // Date.now() alone returned one value here, so both records shared an id
    // and deleting one deleted the other.
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-27T06:00:00.000Z'));

    const first = createId('tsk');
    const second = createId('tsk');
    expect(first).not.toBe(second);
  });

  it('does not repeat an id over many calls', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-27T06:00:00.000Z'));

    const ids = new Set(Array.from({ length: 200 }, () => createId('cmt')));
    expect(ids.size).toBe(200);
  });
});
