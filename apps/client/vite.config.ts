import { defineConfig } from 'vite';

const api = { target: 'http://127.0.0.1:8787', ws: true };
export default defineConfig({
  root: import.meta.dirname,
  server: { port: 5173, strictPort: true, proxy: { '/api': api } },
  build: { target: 'es2022', chunkSizeWarningLimit: 800 },
});
