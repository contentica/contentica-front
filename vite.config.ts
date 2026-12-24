import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

const proxy = {
  '/api': {
    target: process.env.CONTENTICA_API_ORIGIN || 'http://127.0.0.1:8000',
    rewrite: (path: string) => path.replace(/^\/api(?=\/|$)/, ''),
  },
};

export default defineConfig({
  plugins: [react()],
  server: { proxy },
  preview: { proxy },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/test/setup.ts',
  },
});
