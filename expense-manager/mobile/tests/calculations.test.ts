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

describe('search', () => {
  const lunch = tx({ amount: 45.5, categoryId: 'food', note: 'Team lunch' });
  const taxi = tx({ amount: 145, categoryId: 'transport', note: 'Airport ride' });
  const rows = [lunch, taxi];

  it('matches a word in the note, ignoring case', () => {
    expect(filterTransactions(rows, { searchQuery: 'LUNCH' }).map((t) => t.id)).toEqual([lunch.id]);
  });

  it('matches the name of the category, not only its id', () => {
    expect(filterTransactions(rows, { searchQuery: 'transport' }).map((t) => t.id)).toEqual([taxi.id]);
    expect(filterTransactions(rows, { searchQuery: 'food & dining' }).map((t) => t.id)).toEqual([lunch.id]);
  });

  it('matches an amount only when the query is that amount', () => {
    expect(filterTransactions(rows, { searchQuery: '145' }).map((t) => t.id)).toEqual([taxi.id]);
    expect(filterTransactions(rows, { searchQuery: '45.5' }).map((t) => t.id)).toEqual([lunch.id]);
  });

  it('does not match an amount that merely contains the digits', () => {
    // "5" used to match every amount holding a 5, and "45" also matched 145.
    expect(filterTransactions(rows, { searchQuery: '5' })).toEqual([]);
    expect(filterTransactions(rows, { searchQuery: '45' })).toEqual([]);
  });

  it('trims the query and keeps every row when it is blank', () => {
    expect(filterTransactions(rows, { searchQuery: '  lunch  ' }).map((t) => t.id)).toEqual([lunch.id]);
    expect(filterTransactions(rows, { searchQuery: '   ' })).toHaveLength(2);
  });

  it('combines the search with a category filter', () => {
    expect(
      filterTransactions(rows, { searchQuery: 'ride', categoryId: 'transport' }).map((t) => t.id),
    ).toEqual([taxi.id]);
    expect(filterTransactions(rows, { searchQuery: 'ride', categoryId: 'food' })).toEqual([]);
  });
});

describe('sorting by date', () => {
  const older = tx({ amount: 5, date: '2026-11-02' });
  const newer = tx({ amount: 300, date: '2026-12-20' });
  const middle = tx({ amount: 80, date: '2026-12-01' });
  const rows = [older, newer, middle];

  it('sorts newest and oldest by date', () => {
    expect(sortTransactions(rows, 'newest').map((t) => t.id)).toEqual([newer.id, middle.id, older.id]);
    expect(sortTransactions(rows, 'oldest').map((t) => t.id)).toEqual([older.id, middle.id, newer.id]);
  });

  it('does not reorder the array it was given', () => {
    const before = rows.map((t) => t.id);
    sortTransactions(rows, 'highest');
    expect(rows.map((t) => t.id)).toEqual(before);
  });

  it('keeps the given order when two transactions share a date', () => {
    const first = tx({ amount: 1, date: '2026-12-05' });
    const second = tx({ amount: 2, date: '2026-12-05' });
    expect(sortTransactions([first, second], 'newest').map((t) => t.id)).toEqual([first.id, second.id]);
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

  it('adds a category total the way it adds the grand total', () => {
    const transactions = [
      tx({ categoryId: 'food', amount: 10.1 }),
      tx({ categoryId: 'food', amount: 20.2 }),
      tx({ categoryId: 'transport', amount: 5 }),
    ];

    const summaries = calculateCategoryTotals(transactions);
    const food = summaries.find((summary) => summary.categoryId === 'food')!;

    expect(food.total).toBe(30.3);
    expect(summaries.reduce((sum, summary) => sum + summary.total, 0)).toBeCloseTo(
      calculateTotalSpending(transactions),
      10
    );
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
