import { describe, it, expect } from 'vitest';
import { transactionSchema } from '../src/schemas/transaction.schema';

const valid = { amount: '42.50', categoryId: 'food', date: '2026-12-08', note: 'Lunch' };

describe('transaction schema', () => {
  it('accepts a complete transaction', () => {
    const result = transactionSchema.safeParse(valid);
    expect(result.success).toBe(true);
  });

  it('accepts an amount without decimals and without a note', () => {
    expect(transactionSchema.safeParse({ amount: '7', categoryId: 'food', date: '2026-12-08' }).success).toBe(true);
  });

  it('rejects an empty amount', () => {
    const result = transactionSchema.safeParse({ ...valid, amount: '' });
    expect(result.success).toBe(false);
  });

  it('rejects zero and negative amounts', () => {
    expect(transactionSchema.safeParse({ ...valid, amount: '0' }).success).toBe(false);
    expect(transactionSchema.safeParse({ ...valid, amount: '-15' }).success).toBe(false);
  });

  it('rejects more than two decimal places', () => {
    const result = transactionSchema.safeParse({ ...valid, amount: '10.999' });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].message).toContain('2 decimal places');
    }
  });

  it('rejects a missing category', () => {
    expect(transactionSchema.safeParse({ ...valid, categoryId: '' }).success).toBe(false);
  });

  it('rejects an unparseable date', () => {
    expect(transactionSchema.safeParse({ ...valid, date: 'not-a-date' }).success).toBe(false);
  });

  it('rejects a note longer than 200 characters', () => {
    const result = transactionSchema.safeParse({ ...valid, note: 'x'.repeat(201) });
    expect(result.success).toBe(false);
  });
});
