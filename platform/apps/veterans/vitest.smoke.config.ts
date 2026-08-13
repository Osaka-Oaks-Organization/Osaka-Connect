import { defineConfig } from 'vitest/config';

/** Live HTTP smoke — requires app on SMOKE_BASE_URL (default :3003). */
export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['tests/smoke.test.ts'],
    reporters: ['default', 'junit'],
    outputFile: {
      junit: './junit.smoke.xml',
    },
    testTimeout: 20_000,
  },
});
