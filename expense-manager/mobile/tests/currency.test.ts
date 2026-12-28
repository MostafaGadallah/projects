import { describe, it, expect } from 'vitest';
import { formatCurrency } from '../src/utils/currency';

describe('formatCurrency', () => {
  it('puts a currency code before the number and a symbol against it', () => {
    expect(formatCurrency(1234.5, 'EGP')).toBe('EGP 1,234.50');
    expect(formatCurrency(1234.5, '$')).toBe('$1,234.50');
  });

  it('keeps the minus sign in front of the symbol', () => {
    expect(formatCurrency(-12, 'EGP')).toBe('-EGP 12.00');
  });

  it('falls back to zero instead of printing NaN', () => {
    expect(formatCurrency(Number.NaN, 'EGP')).toBe('EGP 0.00');
  });
});
