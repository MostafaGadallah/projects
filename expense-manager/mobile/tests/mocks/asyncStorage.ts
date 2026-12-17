/**
 * In-memory stand-in for @react-native-async-storage/async-storage so the
 * storage layer can be tested in plain Node without a device or a simulator.
 */
const store = new Map<string, string>();

const AsyncStorage = {
  async getItem(key: string): Promise<string | null> {
    return store.has(key) ? (store.get(key) as string) : null;
  },
  async setItem(key: string, value: string): Promise<void> {
    store.set(key, value);
  },
  async removeItem(key: string): Promise<void> {
    store.delete(key);
  },
  async clear(): Promise<void> {
    store.clear();
  },
  /** Test helper: drop everything between tests. */
  __reset(): void {
    store.clear();
  },
  /** Test helper: write a raw (possibly corrupted) value. */
  __raw(key: string, value: string): void {
    store.set(key, value);
  },
};

export default AsyncStorage;
