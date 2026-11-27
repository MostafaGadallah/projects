import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Stores a value in AsyncStorage safely (serializes non-string values to JSON).
 */
export async function setItem<T>(key: string, value: T): Promise<void> {
  try {
    const stringValue = typeof value === 'string' ? value : JSON.stringify(value);
    await AsyncStorage.setItem(key, stringValue);
  } catch (error) {
    console.error(`[Storage] Failed to save key "${key}":`, error);
    throw error;
  }
}

/**
 * Retrieves a value from AsyncStorage safely (parses JSON if applicable).
 */
export async function getItem<T>(key: string): Promise<T | null> {
  try {
    const value = await AsyncStorage.getItem(key);
    if (value === null) return null;

    try {
      return JSON.parse(value) as T;
    } catch {
      return value as unknown as T;
    }
  } catch (error) {
    console.error(`[Storage] Failed to get key "${key}":`, error);
    return null;
  }
}

/**
 * Removes an item from AsyncStorage.
 */
export async function removeItem(key: string): Promise<void> {
  try {
    await AsyncStorage.removeItem(key);
  } catch (error) {
    console.error(`[Storage] Failed to remove key "${key}":`, error);
    throw error;
  }
}

/**
 * Clears all AsyncStorage keys managed by the application.
 */
export async function clearAll(): Promise<void> {
  try {
    await AsyncStorage.clear();
  } catch (error) {
    console.error('[Storage] Failed to clear storage:', error);
    throw error;
  }
}
