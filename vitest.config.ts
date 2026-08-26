import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['packages/*/src/**/*.test.ts'],
    // No implementation package exists yet — the schema milestone adds the first one.
    passWithNoTests: true,
  },
});
