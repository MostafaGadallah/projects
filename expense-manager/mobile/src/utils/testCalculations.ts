import {
  calculateTotalSpending,
  calculateMonthlyTotal,
  calculatePreviousMonthTotal,
  calculateWeeklyTotal,
  calculateAverageTransaction,
  getLargestExpense,
  getSmallestExpense,
  calculateMonthOverMonthChange,
  calculateCategoryTotals,
  filterTransactions,
  sortTransactions,
} from './calculations';
import { formatCurrency, parseAmountInput } from './currency';
import { Transaction } from '../types/transaction';

export const runCalculationVerification = (): { success: boolean; log: string[] } => {
  const logs: string[] = [];

  const mockTransactions: Transaction[] = [
    {
      id: 'tx_1',
      amount: 45.5,
      categoryId: 'food',
      date: '2026-09-15',
      note: 'Team lunch',
      createdAt: '2026-09-15T12:00:00Z',
      updatedAt: '2026-09-15T12:00:00Z',
    },
    {
      id: 'tx_2',
      amount: 120.0,
      categoryId: 'bills',
      date: '2026-09-18',
      note: 'Electricity bill',
      createdAt: '2026-09-18T14:00:00Z',
      updatedAt: '2026-09-18T14:00:00Z',
    },
    {
      id: 'tx_3',
      amount: 15.0,
      categoryId: 'food',
      date: '2026-08-20',
      note: 'Coffee',
      createdAt: '2026-08-20T09:00:00Z',
      updatedAt: '2026-08-20T09:00:00Z',
    },
  ];

  // 1. Monthly Total
  const septTotal = calculateMonthlyTotal(mockTransactions, '2026-09');
  if (septTotal !== 165.5) {
    logs.push(`FAILED: Monthly total expected 165.5, got ${septTotal}`);
  } else {
    logs.push(`PASSED: Monthly total = 165.5`);
  }

  // 2. Previous Month Total
  const prevTotal = calculatePreviousMonthTotal(mockTransactions, '2026-09');
  if (prevTotal !== 15.0) {
    logs.push(`FAILED: Previous month total expected 15.0, got ${prevTotal}`);
  } else {
    logs.push(`PASSED: Previous month total = 15.0`);
  }

  // 3. Month over Month Change
  const mom = calculateMonthOverMonthChange(mockTransactions, '2026-09');
  if (mom.percentageChange !== 1003.33 || !mom.isIncrease) {
    logs.push(`FAILED: MoM change calculation failed: ${JSON.stringify(mom)}`);
  } else {
    logs.push(`PASSED: MoM change correctly calculated +1003.33%`);
  }

  // 4. Average Expense
  const avg = calculateAverageTransaction(mockTransactions);
  if (avg !== 60.17) {
    logs.push(`FAILED: Average transaction expected 60.17, got ${avg}`);
  } else {
    logs.push(`PASSED: Average transaction = 60.17`);
  }

  // 5. Largest & Smallest
  const largest = getLargestExpense(mockTransactions);
  const smallest = getSmallestExpense(mockTransactions);
  if (largest?.id !== 'tx_2' || smallest?.id !== 'tx_3') {
    logs.push(`FAILED: Largest/Smallest calculation mismatch`);
  } else {
    logs.push(`PASSED: Largest ($120) and Smallest ($15) correctly identified`);
  }

  // 6. Sorting
  const sortedHighest = sortTransactions(mockTransactions, 'highest');
  if (sortedHighest[0].id !== 'tx_2' || sortedHighest[2].id !== 'tx_3') {
    logs.push(`FAILED: Transaction sorting by highest failed`);
  } else {
    logs.push(`PASSED: Transaction sorting by highest amount verified`);
  }

  // 7. Currency Formatting
  if (formatCurrency(45.5, '$') !== '$45.50' || formatCurrency(45.5, 'EGP') !== 'EGP 45.50') {
    logs.push(`FAILED: Currency formatting failed`);
  } else {
    logs.push(`PASSED: Currency formatting ($ and EGP) verified`);
  }

  const allPassed = !logs.some((l) => l.startsWith('FAILED'));
  return { success: allPassed, log: logs };
};
