import { Transaction, TransactionFilter } from '../types/transaction';
import { CATEGORY_MAP } from '../constants/categories';
import { isDateInMonth, getCurrentMonthKey, getPreviousMonthKey, isDateInPastDays } from './dates';

export interface CategorySummary {
  categoryId: string;
  categoryName: string;
  color: string;
  icon: string;
  total: number;
  count: number;
  percentage: number;
}

export interface MonthOverMonthResult {
  currentTotal: number;
  previousTotal: number;
  percentageChange: number | null;
  formattedChange: string;
  isIncrease: boolean;
  isDecrease: boolean;
}

export type SortOption = 'newest' | 'oldest' | 'highest' | 'lowest';

/**
 * Calculates total spending for a given list of transactions.
 */
/** Money is summed in cents and handed back as a two-decimal number. */
const roundToCents = (value: number): number => Math.round(value * 100) / 100;

export const calculateTotalSpending = (transactions: Transaction[]): number => {
  // Adding floats directly gives 30.299999999999997 for 10.1 + 20.2, which
  // shows up in any total that is not passed through formatCurrency.
  return roundToCents(transactions.reduce((sum, t) => sum + (Number(t.amount) || 0), 0));
};

/**
 * Calculates total spending for the current active month.
 */
export const calculateMonthlyTotal = (
  transactions: Transaction[],
  monthKey: string = getCurrentMonthKey()
): number => {
  const monthTransactions = transactions.filter((t) => isDateInMonth(t.date, monthKey));
  return calculateTotalSpending(monthTransactions);
};

/**
 * Calculates total spending for the previous month.
 */
export const calculatePreviousMonthTotal = (
  transactions: Transaction[],
  currentMonthKey: string = getCurrentMonthKey()
): number => {
  const prevMonthKey = getPreviousMonthKey(currentMonthKey);
  return calculateMonthlyTotal(transactions, prevMonthKey);
};

/**
 * Calculates total spending for the past N days (default 7 days).
 */
export const calculateWeeklyTotal = (transactions: Transaction[], days: number = 7): number => {
  const weeklyTx = transactions.filter((t) => isDateInPastDays(t.date, days));
  return calculateTotalSpending(weeklyTx);
};

/**
 * Calculates average transaction amount.
 */
export const calculateAverageTransaction = (transactions: Transaction[]): number => {
  if (!transactions || transactions.length === 0) return 0;
  const total = calculateTotalSpending(transactions);
  return Math.round((total / transactions.length) * 100) / 100;
};

/**
 * Gets the single largest expense transaction.
 */
export const getLargestExpense = (transactions: Transaction[]): Transaction | null => {
  if (!transactions || transactions.length === 0) return null;
  return transactions.reduce((max, t) => (t.amount > max.amount ? t : max), transactions[0]);
};

/**
 * Gets the single smallest expense transaction.
 */
export const getSmallestExpense = (transactions: Transaction[]): Transaction | null => {
  if (!transactions || transactions.length === 0) return null;
  return transactions.reduce((min, t) => (t.amount < min.amount ? t : min), transactions[0]);
};

/**
 * Calculates Month-Over-Month spending change with safe zero-division handling.
 */
export const calculateMonthOverMonthChange = (
  transactions: Transaction[],
  currentMonthKey: string = getCurrentMonthKey()
): MonthOverMonthResult => {
  const currentTotal = calculateMonthlyTotal(transactions, currentMonthKey);
  const previousTotal = calculatePreviousMonthTotal(transactions, currentMonthKey);

  if (previousTotal === 0 && currentTotal === 0) {
    return {
      currentTotal: 0,
      previousTotal: 0,
      percentageChange: 0,
      formattedChange: '0%',
      isIncrease: false,
      isDecrease: false,
    };
  }

  if (previousTotal === 0) {
    return {
      currentTotal,
      previousTotal: 0,
      percentageChange: 100,
      formattedChange: '+100%',
      isIncrease: true,
      isDecrease: false,
    };
  }

  const diff = currentTotal - previousTotal;
  const pct = (diff / previousTotal) * 100;
  const roundedPct = Math.round(pct * 100) / 100;

  const isIncrease = roundedPct > 0;
  const isDecrease = roundedPct < 0;
  const formattedChange = `${isIncrease ? '+' : ''}${roundedPct}%`;

  return {
    currentTotal,
    previousTotal,
    percentageChange: roundedPct,
    formattedChange,
    isIncrease,
    isDecrease,
  };
};

/**
 * Groups transactions by category and calculates spending breakdown & percentage.
 */
export const calculateCategoryTotals = (transactions: Transaction[]): CategorySummary[] => {
  const grandTotal = calculateTotalSpending(transactions);
  const map: Record<string, { total: number; count: number }> = {};

  transactions.forEach((t) => {
    if (!map[t.categoryId]) {
      map[t.categoryId] = { total: 0, count: 0 };
    }
    map[t.categoryId].total += Number(t.amount) || 0;
    map[t.categoryId].count += 1;
  });

  const summaries: CategorySummary[] = Object.keys(map).map((catId) => {
    const cat = CATEGORY_MAP[catId] || {
      name: 'Other',
      color: '#8395A7',
      icon: 'ellipsis-horizontal-circle-outline',
    };
    // The same two-decimal rule the grand total uses: adding 10.1 and 20.2 in
    // a category left 30.299999999999997 on the breakdown while the total above
    // it read 30.3, and the percentages were built on the unrounded number.
    const total = roundToCents(map[catId].total);
    const percentage = grandTotal > 0 ? (total / grandTotal) * 100 : 0;

    return {
      categoryId: catId,
      categoryName: cat.name,
      color: cat.color,
      icon: cat.icon,
      total,
      count: map[catId].count,
      percentage: Math.round(percentage * 10) / 10,
    };
  });

  return summaries.sort((a, b) => b.total - a.total);
};

/**
 * Sorts transactions by specified order.
 */
export const sortTransactions = (
  transactions: Transaction[],
  sortBy: SortOption = 'newest'
): Transaction[] => {
  const list = [...transactions];
  switch (sortBy) {
    case 'newest':
      return list.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    case 'oldest':
      return list.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    case 'highest':
      return list.sort((a, b) => b.amount - a.amount);
    case 'lowest':
      return list.sort((a, b) => a.amount - b.amount);
    default:
      return list;
  }
};

/**
 * Filters transactions by search query, category, and date range.
 */
export const filterTransactions = (
  transactions: Transaction[],
  filter: TransactionFilter,
  sortBy: SortOption = 'newest'
): Transaction[] => {
  const filtered = transactions.filter((t) => {
    // Search matching note or category name
    if (filter.searchQuery && filter.searchQuery.trim().length > 0) {
      const q = filter.searchQuery.trim().toLowerCase();
      const cat = CATEGORY_MAP[t.categoryId];
      const catName = cat ? cat.name.toLowerCase() : '';
      const note = t.note ? t.note.toLowerCase() : '';

      // The amount is searched only when the query is that amount. Substring
      // matching made a search for "5" match every amount with a 5 anywhere in
      // it, which is nearly every transaction, and a search for "45" match 145.
      const amountQuery = Number(q.replace(/,/g, ''));
      const matchesAmount =
        Number.isFinite(amountQuery) && Math.abs(t.amount - amountQuery) < 0.005;

      const matchesSearch = catName.includes(q) || note.includes(q) || matchesAmount;
      if (!matchesSearch) return false;
    }

    // Category filter
    if (filter.categoryId && filter.categoryId !== 'all') {
      if (t.categoryId !== filter.categoryId) return false;
    }

    // Month filter
    if (filter.month && filter.month !== 'all') {
      if (!isDateInMonth(t.date, filter.month)) return false;
    }

    // Date range filter. A transaction may carry a full timestamp while the
    // filter carries a plain date, and '2026-12-20T09:00' > '2026-12-20' as
    // strings, which silently dropped everything saved on the end date.
    const day = t.date.slice(0, 10);
    if (filter.startDate && day < filter.startDate.slice(0, 10)) return false;
    if (filter.endDate && day > filter.endDate.slice(0, 10)) return false;

    return true;
  });

  return sortTransactions(filtered, sortBy);
};

/**
 * Gets recent N transactions sorted descending by date.
 */
export const getRecentTransactions = (transactions: Transaction[], limit: number = 5): Transaction[] => {
  return sortTransactions(transactions, 'newest').slice(0, limit);
};
