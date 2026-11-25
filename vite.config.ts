import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Static build for GitHub Pages. Relative base so it works under /<repo>/; routing is hash-based.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { outDir: 'dist', emptyOutDir: true, chunkSizeWarningLimit: 900 },
})
