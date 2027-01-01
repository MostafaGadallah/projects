import { describe, it, expect } from 'vitest';
import { formatCurrency, formatOrderNumber, formatDate } from '../formatters';

describe('formatCurrency', () => {
  it('shows two decimals and groups thousands', () => {
    expect(formatCurrency(1250)).toContain('1,250.00');
  });

  it('keeps the decimals on a round amount', () => {
    expect(formatCurrency(0)).toContain('0.00');
    expect(formatCurrency(40)).toContain('40.00');
  });

  it('rounds to the cent instead of printing a long fraction', () => {
    expect(formatCurrency(19.999)).toContain('20.00');
  });
});

describe('formatOrderNumber', () => {
  it('reads out six characters of the id, upper-cased', () => {
    expect(formatOrderNumber('a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d')).toBe('APX-A1B2C3');
  });

  it('keeps the same reference for the same id', () => {
    const id = '12345678-0000-4000-8000-000000000000';
    expect(formatOrderNumber(id)).toBe(formatOrderNumber(id));
  });
});

describe('formatDate', () => {
  it('writes a readable day', () => {
    expect(formatDate('2026-03-14T12:00:00.000Z')).toBe('Mar 14, 2026');
  });
});
