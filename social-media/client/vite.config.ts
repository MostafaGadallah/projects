/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
  },
  server: {
    port: 3113,
    proxy: {
      // The client calls /api/*; forward it to the Express server in dev so the
      // documented `npm run dev` flow needs no extra environment variable.
      '/api': { target: 'http://localhost:5113', changeOrigin: true },
    },
  },
})

