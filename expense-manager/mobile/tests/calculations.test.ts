import { describe, it, expect } from 'vitest';
import {
  calculateTotalSpending,
  calculateCategoryTotals,
  calculateMonthOverMonthChange,
  filterTransactions,
  getLargestExpense,
  sortTransactions,
} from '../src/utils/calculations';
import { Transaction } from '../src/types/transaction';

let counter = 0;
const tx = (overrides: Partial<Transaction>): Transaction => {
  counter += 1;
  return {
    id: `tx-${counter}`,
    amount: 10,
    categoryId: 'food',
    date: '2026-12-01',
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
    ...overrides,
  };
};

describe('totals', () => {
  it('adds money without float drift', () => {
    const total = calculateTotalSpending([tx({ amount: 10.1 }), tx({ amount: 20.2 })]);
    expect(total).toBe(30.3);
  });

  it('ignores a transaction whose amount is not a number', () => {
    const broken = { ...tx({}), amount: Number.NaN };
    expect(calculateTotalSpending([tx({ amount: 5 }), broken])).toBe(5);
  });
});

describe('date range filter', () => {
  it('keeps a transaction saved on the end date with a time on it', () => {
    const onEndDate = tx({ date: '2026-12-20T09:30:00.000Z' });
    const afterEndDate = tx({ date: '2026-12-21' });

    const result = filterTransactions([onEndDate, afterEndDate], {
      startDate: '2026-12-01',
      endDate: '2026-12-20',
    });

    expect(result.map((item) => item.id)).toEqual([onEndDate.id]);
  });

  it('keeps a transaction saved on the start date', () => {
    const onStart = tx({ date: '2026-12-01T23:00:00.000Z' });
    const before = tx({ date: '2026-11-30' });

    const result = filterTransactions([onStart, before], {
      startDate: '2026-12-01',
      endDate: '2026-12-31',
    });

    expect(result.map((item) => item.id)).toEqual([onStart.id]);
  });
});

describe('month and category breakdown', () => {
  it('filters to the month the caller asked for', () => {
    const december = tx({ date: '2026-12-04', amount: 40 });
    const november = tx({ date: '2026-11-04', amount: 90 });

    const result = filterTransactions([december, november], { month: '2026-12' });

    expect(result).toHaveLength(1);
    expect(result[0].id).toBe(december.id);
  });

  it('reports a share of the total per category that adds up', () => {
    const summaries = calculateCategoryTotals([
      tx({ categoryId: 'food', amount: 30 }),
      tx({ categoryId: 'transport', amount: 10 }),
    ]);

    expect(summaries[0].categoryId).toBe('food');
    expect(summaries[0].total).toBe(30);
    expect(summaries[0].percentage).toBe(75);
    expect(summaries[1].percentage).toBe(25);
  });
});

describe('sorting and extremes', () => {
  it('picks the largest expense by value, not by the order it arrived in', () => {
    const small = tx({ amount: 9 });
    const large = tx({ amount: 100 });

    expect(getLargestExpense([small, large])?.id).toBe(large.id);
    expect(getLargestExpense([])).toBeNull();
  });

  it('sorts highest and lowest by amount', () => {
    const small = tx({ amount: 9 });
    const large = tx({ amount: 100 });

    expect(sortTransactions([small, large], 'highest')[0].id).toBe(large.id);
    expect(sortTransactions([small, large], 'lowest')[0].id).toBe(small.id);
  });
});

describe('month over month', () => {
  it('reports no change when both months are empty', () => {
    const result = calculateMonthOverMonthChange([], '2026-12');
    expect(result).toMatchObject({ currentTotal: 0, previousTotal: 0, percentageChange: 0 });
  });

  it('reports a rise against last month', () => {
    const result = calculateMonthOverMonthChange(
      [tx({ date: '2026-12-05', amount: 150 }), tx({ date: '2026-11-05', amount: 100 })],
      '2026-12'
    );

    expect(result.currentTotal).toBe(150);
    expect(result.previousTotal).toBe(100);
    expect(result.percentageChange).toBe(50);
    expect(result.isIncrease).toBe(true);
  });
});
