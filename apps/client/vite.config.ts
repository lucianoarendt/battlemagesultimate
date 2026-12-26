import { defineConfig } from 'vite';

const { BM_PORT = '5173', BM_API_PORT = '8787' } = process.env;
const api = { target: `http://127.0.0.1:${BM_API_PORT}`, ws: true };
export default defineConfig({
  root: import.meta.dirname,
  server: { port: Number(BM_PORT), strictPort: true, proxy: { '/api': api } },
  build: { target: 'es2022', chunkSizeWarningLimit: 800 },
});
