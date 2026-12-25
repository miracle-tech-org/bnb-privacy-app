import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 3000,
    // Send /api calls to the Express server, so the browser sees one origin in development
    proxy: {
      // Override with API_PROXY_TARGET if the API runs on another port
      '/api': process.env.API_PROXY_TARGET ?? 'http://localhost:5000',
    },
  },
  // The Zama SDK loads its own WebAssembly files, so Vite must not pre-bundle it
  optimizeDeps: {
    exclude: ['@fhevm/sdk'],
  },
})
