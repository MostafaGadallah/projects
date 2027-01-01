/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The API client calls a relative "/api", and the server listens on :5101, so
// the dev server has to proxy it. Without this every request 404s against Vite.
export default defineConfig({
  plugins: [react()],
  test: {
    include: ['tests/**/*.test.ts'],
  },
  server: {
    port: 3101,
    proxy: {
      '/api': {
        target: 'http://localhost:5101',
        changeOrigin: true,
      },
    },
  },
})
