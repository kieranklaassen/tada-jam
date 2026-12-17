import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The 3D games whose solids are cut too (three.ts). The other three build theirs
// from boxes and cloth, or count on the points of the round ones.
const CUT = /\/games\/(sand-kingdom|tea-time|tiny-island)\//

// The Waldorf games by themselves, for the iPad app (ios/, target Waldorf).
export default defineConfig({
  root: import.meta.dirname,
  plugins: [
    react(),
    { name: 'cut-solids', enforce: 'pre', resolveId: (id, from) => (id === 'three' && from && CUT.test(from) ? `${import.meta.dirname}/three.ts` : null) },
  ],
  server: { host: true },
  build: { outDir: '../../dist-waldorf', emptyOutDir: true },
})
