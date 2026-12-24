import { resolve } from 'node:path';
import { defineConfig } from 'vitest/config';
import { offline } from './scripts/offline.ts';

export default defineConfig({
  base: './',
  plugins: [offline(resolve(import.meta.dirname, 'public'))],
  build: {
    target: 'es2022',
    outDir: 'dist',
    // The game and its living style guide (styleguide.html).
    rollupOptions: { input: { main: resolve(import.meta.dirname, 'index.html'), styleguide: resolve(import.meta.dirname, 'styleguide.html') } },
  },
  test: {
    include: ['src/sim/**/*.test.ts', 'src/design/**/*.test.ts', 'src/render/*.test.ts', 'src/ui/*.test.ts', 'src/lang/*.test.ts'],
    environment: 'node',
    // Many tests play whole games, and a build machine can take several times as long over one. This is to catch a hang.
    testTimeout: 30_000,
    coverage: {
      provider: 'v8',
      include: ['src/sim/**/*.ts'],
      exclude: ['src/sim/**/*.test.ts', 'src/sim/index.ts', 'src/sim/plans/**'],
      reporter: ['text-summary', 'html'],
      reportsDirectory: 'coverage',
      thresholds: { lines: 80, functions: 80, statements: 80, branches: 70 },
    },
  },
});
