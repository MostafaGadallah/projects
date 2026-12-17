import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
  resolve: {
    alias: {
      // The app talks to AsyncStorage on device; tests use an in-memory mock.
      '@react-native-async-storage/async-storage': path.resolve(__dirname, './tests/mocks/asyncStorage.ts'),
    },
  },
});
