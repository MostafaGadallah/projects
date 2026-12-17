import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // The client calls /api/*; forward it to the Express server in dev so
      //  works without a separate origin or CORS setup.
      '/api': { target: 'http://localhost:5111', changeOrigin: true },
    },
  },
})
