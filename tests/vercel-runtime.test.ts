import { execFileSync } from 'node:child_process';
import { test } from 'vitest';

// Vercel cannot require() ES modules. jwks-rsa 4 does exactly that, which crashes
// every API route, so package.json overrides it with version 3.
test('firebase-admin loads without require(esm)', () => {
  execFileSync(process.execPath, [
    '--no-experimental-require-module',
    '-e',
    'require("firebase-admin/app"); require("firebase-admin/auth"); require("firebase-admin/firestore")',
  ]);
});
