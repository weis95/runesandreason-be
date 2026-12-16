import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['test/**/*.e2e-spec.ts'],
    environment: 'node',
    // Each database fixture applies real PostgreSQL DDL, including on Docker Desktop.
    testTimeout: 20000,
    hookTimeout: 20000,
    fileParallelism: false,
  },
});
