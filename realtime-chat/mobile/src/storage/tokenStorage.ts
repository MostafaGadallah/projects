import AsyncStorage from '@react-native-async-storage/async-storage';

const TOKEN_KEY = '@chat_auth_token';

export const tokenStorage = {
  getToken: async (): Promise<string | null> => {
    try {
      return await AsyncStorage.getItem(TOKEN_KEY);
    } catch (error) {
      console.error('[tokenStorage] Error reading token from storage:', error);
      return null;
    }
  },

  setToken: async (token: string): Promise<void> => {
    try {
      await AsyncStorage.setItem(TOKEN_KEY, token);
    } catch (error) {
      console.error('[tokenStorage] Error saving token to storage:', error);
    }
  },

  removeToken: async (): Promise<void> => {
    try {
      await AsyncStorage.removeItem(TOKEN_KEY);
    } catch (error) {
      console.error('[tokenStorage] Error removing token from storage:', error);
    }
  },
};
