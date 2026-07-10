import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

const testDbPath = fileURLToPath(new URL('./tests/test.db', import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('.', import.meta.url)),
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./tests/setup.js'],
    globalSetup: ['./tests/global-setup.js'],
    // Os testes de integração compartilham um único arquivo SQLite; rodar os
    // arquivos de teste em paralelo causa condição de corrida entre o
    // afterEach de um arquivo e os dados sendo usados por outro.
    fileParallelism: false,
    env: {
      DATABASE_URL: `file:${testDbPath}`,
      JWT_SECRET: 'test-secret',
      APP_URL: 'http://localhost:3000',
      NODE_ENV: 'test',
    },
  },
});
