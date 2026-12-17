import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Relative base: the same build is served from GitHub Pages (/carddemo-screen-check/) and by a
// running instance at /__xray/, where it can also follow the instance live.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { outDir: 'dist', emptyOutDir: true, chunkSizeWarningLimit: 1200 },
  server: { port: 5181 },
});
