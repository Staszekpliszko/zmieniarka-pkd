import { defineConfig } from 'vitest/config';

export default defineConfig({
  root: 'src',
  base: './',
  build: { outDir: '../dist', emptyOutDir: true, chunkSizeWarningLimit: 3000 },
  test: { root: '.', include: ['tests/**/*.test.ts'] },
});
