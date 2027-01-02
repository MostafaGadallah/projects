/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import path from 'path';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}', 'tests/**/*.test.{ts,tsx}'],
    setupFiles: ['./src/test/setup.ts'],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@components': path.resolve(__dirname, './src/components'),
      '@features': path.resolve(__dirname, './src/features'),
      '@hooks': path.resolve(__dirname, './src/hooks'),
      '@services': path.resolve(__dirname, './src/services'),
      '@utils': path.resolve(__dirname, './src/utils'),
      '@types': path.resolve(__dirname, './src/types'),
    },
  },
  build: {
    rollupOptions: {
      output: {
        // The chart library is the heaviest dependency; keeping it in its own
        // chunk keeps the app bundle small and cacheable.
        manualChunks: {
          charts: ['recharts'],
          react: ['react', 'react-dom', 'react-router'],
        },
      },
    },
  },
  server: {
    port: 3109,
    proxy: {
      '/api': {
        target: 'http://localhost:5109',
        changeOrigin: true,
      },
      '/socket.io': {
        target: 'http://localhost:5109',
        ws: true,
      },
    },
  },
});
