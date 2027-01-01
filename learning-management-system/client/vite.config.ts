/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['./src/test/setup.ts'],
  },
  server: {
    port: 3111,
    proxy: {
      // The client calls /api/*; forward it to the Express server in dev so
      //  works without a separate origin or CORS setup.
      '/api': { target: 'http://localhost:5111', changeOrigin: true },
    },
  },
})
