import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The Waldorf games by themselves, for the iPad app (ios/, target Waldorf).
export default defineConfig({
  root: import.meta.dirname,
  plugins: [react()],
  server: { host: true },
  build: { outDir: '../../dist-waldorf', emptyOutDir: true },
})
