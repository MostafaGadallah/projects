import { storage } from './storage';
import { STORAGE_KEYS } from '../constants/storageKeys';
import { Transaction } from '../types/transaction';

/**
 * High-level offline-first storage operations for Transactions.
 */
export const transactionStorage = {
  async getTransactions(): Promise<Transaction[]> {
    const data = await storage.getItem<Transaction[]>(STORAGE_KEYS.TRANSACTIONS, []);
    if (!Array.isArray(data)) {
      console.warn('[TransactionStorage] Corrupted storage data reset to empty array');
      await storage.setItem(STORAGE_KEYS.TRANSACTIONS, []);
      return [];
    }
    return data;
  },

  async saveTransactions(transactions: Transaction[]): Promise<boolean> {
    return await storage.setItem<Transaction[]>(STORAGE_KEYS.TRANSACTIONS, transactions);
  },

  async addTransaction(transaction: Transaction): Promise<Transaction[]> {
    const existing = await this.getTransactions();
    const updated = [transaction, ...existing];
    const success = await this.saveTransactions(updated);
    if (!success) {
      throw new Error('Failed to persist new transaction to local storage.');
    }
    return updated;
  },

  async updateTransaction(updatedTransaction: Transaction): Promise<Transaction[]> {
    const existing = await this.getTransactions();
    const index = existing.findIndex((t) => t.id === updatedTransaction.id);
    if (index === -1) {
      throw new Error(`Transaction with ID "${updatedTransaction.id}" not found.`);
    }

    const updated = [...existing];
    updated[index] = {
      ...updatedTransaction,
      updatedAt: new Date().toISOString(),
    };

    const success = await this.saveTransactions(updated);
    if (!success) {
      throw new Error('Failed to update transaction in local storage.');
    }
    return updated;
  },

  async deleteTransaction(id: string): Promise<Transaction[]> {
    const existing = await this.getTransactions();
    const updated = existing.filter((t) => t.id !== id);
    const success = await this.saveTransactions(updated);
    if (!success) {
      throw new Error('Failed to delete transaction from local storage.');
    }
    return updated;
  },

  async clearTransactions(): Promise<boolean> {
    return await storage.removeItem(STORAGE_KEYS.TRANSACTIONS);
  },
};
