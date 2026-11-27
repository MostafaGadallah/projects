import React, { createContext, useContext, useEffect, useState, useCallback, ReactNode } from 'react';
import { Transaction, TransactionFormData } from '../types/transaction';
import { transactionStorage } from '../storage/transactionStorage';
import { storage } from '../storage/storage';
import { STORAGE_KEYS } from '../constants/storageKeys';
import { setGlobalCurrencySymbol, getGlobalCurrencySymbol } from '../utils/currency';

interface ExpenseContextType {
  transactions: Transaction[];
  loading: boolean;
  error: string | null;
  currencySymbol: string;
  setCurrencySymbol: (symbol: string) => Promise<void>;
  addTransaction: (data: TransactionFormData) => Promise<Transaction>;
  updateTransaction: (id: string, data: TransactionFormData) => Promise<Transaction>;
  deleteTransaction: (id: string) => Promise<void>;
  refreshTransactions: () => Promise<void>;
  clearAllTransactions: () => Promise<void>;
}

const ExpenseContext = createContext<ExpenseContextType | undefined>(undefined);

export const ExpenseProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [currencySymbol, setCurrencySymbolState] = useState<string>(getGlobalCurrencySymbol());

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const [txData, savedCurrency] = await Promise.all([
        transactionStorage.getTransactions(),
        storage.getItem<string>(STORAGE_KEYS.CURRENCY_SYMBOL, '$'),
      ]);

      setTransactions(txData);
      setCurrencySymbolState(savedCurrency);
      setGlobalCurrencySymbol(savedCurrency);
    } catch (err) {
      console.error('[ExpenseContext] Error loading initial data:', err);
      setError('Failed to load expenses from local storage.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const setCurrencySymbol = async (symbol: string): Promise<void> => {
    const cleanSymbol = symbol.trim() || '$';
    setCurrencySymbolState(cleanSymbol);
    setGlobalCurrencySymbol(cleanSymbol);
    await storage.setItem(STORAGE_KEYS.CURRENCY_SYMBOL, cleanSymbol);
  };

  const addTransaction = async (data: TransactionFormData): Promise<Transaction> => {
    try {
      setError(null);
      const now = new Date().toISOString();
      const newTx: Transaction = {
        id: `tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        amount: parseFloat(data.amount),
        categoryId: data.categoryId,
        date: data.date,
        note: data.note ? data.note.trim() : undefined,
        createdAt: now,
        updatedAt: now,
      };

      const updatedList = await transactionStorage.addTransaction(newTx);
      setTransactions(updatedList);
      return newTx;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save expense.';
      setError(msg);
      throw err;
    }
  };

  const updateTransaction = async (id: string, data: TransactionFormData): Promise<Transaction> => {
    try {
      setError(null);
      const existing = transactions.find((t) => t.id === id);
      if (!existing) {
        throw new Error(`Expense not found.`);
      }

      const updatedTx: Transaction = {
        ...existing,
        amount: parseFloat(data.amount),
        categoryId: data.categoryId,
        date: data.date,
        note: data.note ? data.note.trim() : undefined,
        updatedAt: new Date().toISOString(),
      };

      const updatedList = await transactionStorage.updateTransaction(updatedTx);
      setTransactions(updatedList);
      return updatedTx;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to update expense.';
      setError(msg);
      throw err;
    }
  };

  const deleteTransaction = async (id: string): Promise<void> => {
    try {
      setError(null);
      const updatedList = await transactionStorage.deleteTransaction(id);
      setTransactions(updatedList);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to delete expense.';
      setError(msg);
      throw err;
    }
  };

  const clearAllTransactions = async (): Promise<void> => {
    try {
      setError(null);
      await transactionStorage.clearTransactions();
      setTransactions([]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to clear expenses.';
      setError(msg);
      throw err;
    }
  };

  return (
    <ExpenseContext.Provider
      value={{
        transactions,
        loading,
        error,
        currencySymbol,
        setCurrencySymbol,
        addTransaction,
        updateTransaction,
        deleteTransaction,
        refreshTransactions: loadData,
        clearAllTransactions,
      }}
    >
      {children}
    </ExpenseContext.Provider>
  );
};

export const useExpenses = (): ExpenseContextType => {
  const context = useContext(ExpenseContext);
  if (!context) {
    throw new Error('useExpenses must be used within an ExpenseProvider');
  }
  return context;
};
