import react from '@vitejs/plugin-react';
import {defineConfig} from 'vite';

export default defineConfig({
  plugins: [react()],
  build: {
    // OUT_DIR lets a test build go somewhere other than dist/, which production serves.
    outDir: process.env.OUT_DIR || 'dist',
    emptyOutDir: true,
    // three.js (~500 kB raw) only loads through the lazy import in App.tsx.
    chunkSizeWarningLimit: 700,
  },
});
