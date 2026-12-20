/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const fromRoot = (path: string) =>
  fileURLToPath(new URL(path, import.meta.url));

/** The commit this build comes from (CI's own, else git's), shown in Settings with the build date. */
const commit = () => {
  if (process.env.GITHUB_SHA) return process.env.GITHUB_SHA.slice(0, 7);
  try {
    return execSync('git rev-parse --short HEAD').toString().trim();
  } catch {
    return '';
  }
};

export default defineConfig({
  base: '/character-generator/',
  define: {
    __APP_BUILD__: JSON.stringify({
      date: new Date().toISOString().slice(0, 10),
      commit: commit(),
    }),
  },
  plugins: [react()],
  resolve: {
    alias: {
      '@Test': fromRoot('./test'),
      '@Components': fromRoot('./src/components'),
      '@Contexts': fromRoot('./src/contexts'),
      '@Types': fromRoot('./src/types'),
      '@Ai': fromRoot('./src/ai'),
      '@Content': fromRoot('./src/content'),
      '@I18n': fromRoot('./src/i18n'),
    },
  },
  server: {
    open: true,
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/setupTests.ts'],
    include: ['src/**/*.test.{ts,tsx}', 'scripts/**/*.test.ts'],
    css: false,
    mockReset: true,
  },
});
