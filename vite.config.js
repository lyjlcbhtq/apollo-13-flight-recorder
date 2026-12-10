import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  server: { host: '127.0.0.1', port: 5173, strictPort: true },
  preview: { host: '127.0.0.1', port: 4173 },
  optimizeDeps: { exclude: ['@relate/relate-wasm'] },
  build: { target: 'es2022' },
});
