import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // In development, /api calls are forwarded to the local backend,
    // so the frontend never needs a hardcoded server address.
    proxy: {
      '/api': 'http://localhost:3001',
    },
  },
  build: {
    // The 3D chunk (Three.js + R3F, ~250 kB gzipped) is lazy-loaded with the
    // lobby, so a larger limit is expected there.
    chunkSizeWarningLimit: 1100,
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.js',
    css: false,
  },
})
