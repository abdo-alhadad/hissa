import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// The Worker serves /api/* and the built SPA from the same origin,
// so no CORS and no separate API host.
export default defineConfig({
  plugins: [react()],
  build: { outDir: 'dist', emptyOutDir: true },
  server: { proxy: { '/api': 'http://127.0.0.1:8787' } }
})
