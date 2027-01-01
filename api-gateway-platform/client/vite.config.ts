/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
  },
  server: {
    port: 3103,
    proxy: {
      // '^/api/' rather than '/api': a plain '/api' prefix also swallowed the
      // client's own /api-docs route, so the API Documentation page 404'd.
      '^/api/': {
        target: 'http://localhost:5103',
        changeOrigin: true,
      },
      '/gateway': {
        target: 'http://localhost:5103',
        changeOrigin: true,
      },
      '/demo-api': {
        target: 'http://localhost:5103',
        changeOrigin: true,
      },
    },
  },
});
