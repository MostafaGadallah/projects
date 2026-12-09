import { describe, it, expect, beforeEach } from 'vitest';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { transactionStorage } from '../src/storage/transactionStorage';
import { STORAGE_KEYS } from '../src/constants/storageKeys';
import { Transaction } from '../src/types/transaction';

const make = (id: string, amount = 10): Transaction => ({
  id,
  amount,
  categoryId: 'food',
  date: '2026-12-08',
  createdAt: '2026-12-08T10:00:00.000Z',
  updatedAt: '2026-12-08T10:00:00.000Z',
});

beforeEach(() => {
  (AsyncStorage as unknown as { __reset: () => void }).__reset();
});

describe('transaction storage', () => {
  it('starts empty', async () => {
    await expect(transactionStorage.getTransactions()).resolves.toEqual([]);
  });

  it('adds transactions with the newest first', async () => {
    await transactionStorage.addTransaction(make('a'));
    const after = await transactionStorage.addTransaction(make('b', 20));

    expect(after.map((t) => t.id)).toEqual(['b', 'a']);
    expect((await transactionStorage.getTransactions()).map((t) => t.id)).toEqual(['b', 'a']);
  });

  it('updates a transaction and stamps updatedAt', async () => {
    await transactionStorage.addTransaction(make('a'));
    const [updated] = await transactionStorage.updateTransaction({ ...make('a', 99) });

    expect(updated.amount).toBe(99);
    expect(updated.updatedAt).not.toBe('2026-12-08T10:00:00.000Z');
  });

  it('refuses to update a transaction that does not exist', async () => {
    await expect(transactionStorage.updateTransaction(make('missing'))).rejects.toThrow(/not found/);
  });

  it('deletes a transaction by id', async () => {
    await transactionStorage.addTransaction(make('a'));
    await transactionStorage.addTransaction(make('b'));

    const left = await transactionStorage.deleteTransaction('a');
    expect(left.map((t) => t.id)).toEqual(['b']);
  });

  it('clears every transaction', async () => {
    await transactionStorage.addTransaction(make('a'));
    await transactionStorage.clearTransactions();

    await expect(transactionStorage.getTransactions()).resolves.toEqual([]);
  });

  it('recovers from a corrupted payload instead of crashing', async () => {
    (AsyncStorage as unknown as { __raw: (k: string, v: string) => void }).__raw(
      STORAGE_KEYS.TRANSACTIONS,
      '{not json'
    );

    await expect(transactionStorage.getTransactions()).resolves.toEqual([]);
  });

  it('resets a payload that is not an array', async () => {
    (AsyncStorage as unknown as { __raw: (k: string, v: string) => void }).__raw(
      STORAGE_KEYS.TRANSACTIONS,
      '{"id":"a"}'
    );

    await expect(transactionStorage.getTransactions()).resolves.toEqual([]);
  });
});
