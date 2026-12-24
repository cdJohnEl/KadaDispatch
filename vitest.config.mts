import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url));

export default defineConfig({
  resolve: {
    alias: [
      // This package only exists to fail browser builds.
      { find: 'server-only', replacement: path('./tests/empty.ts') },
      { find: /^@\//, replacement: path('./') },
    ],
  },
  test: {
    include: ['tests/**/*.test.ts'],
    testTimeout: 20_000,
    env: { NEXT_PUBLIC_FIREBASE_PROJECT_ID: 'demo-kadadispatch', NEXT_PUBLIC_DEMO_MODE: 'true' },
  },
});
