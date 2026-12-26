import { describe, it, expect } from 'vitest';
import { formatCurrency, parseAmountInput } from '../src/utils/currency';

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

describe('parseAmountInput', () => {
  it('reads a plain number', () => {
    expect(parseAmountInput('45')).toBe(45);
    expect(parseAmountInput('45.5')).toBe(45.5);
  });

  it('reads a comma as a thousands separator when a dot is the decimal point', () => {
    expect(parseAmountInput('1,234.56')).toBe(1234.56);
    expect(parseAmountInput('1,234,567.8')).toBe(1234567.8);
  });

  it('reads a dot as a thousands separator when a comma is the decimal point', () => {
    expect(parseAmountInput('1.234,56')).toBe(1234.56);
    expect(parseAmountInput('1234,5')).toBe(1234.5);
  });

  it('reads a lone comma followed by three digits as thousands', () => {
    expect(parseAmountInput('1,234')).toBe(1234);
  });

  it('ignores a currency code or symbol in the string', () => {
    expect(parseAmountInput('EGP 1,234.56')).toBe(1234.56);
  });

  it('rounds to two decimals and returns 0 for anything unparseable', () => {
    expect(parseAmountInput('12.345')).toBe(12.35);
    expect(parseAmountInput('abc')).toBe(0);
    expect(parseAmountInput('')).toBe(0);
  });
});
