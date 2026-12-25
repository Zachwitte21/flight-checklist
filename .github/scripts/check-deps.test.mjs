import assert from 'node:assert/strict';
import { test } from 'node:test';

import { checkDeps } from './check-deps.mjs';

const doc = '| Package | Why |\n| --- | --- |\n| `expo` | runtime |\n';

test('a listed dependency passes', () => {
  assert.deepEqual(checkDeps({ dependencies: { expo: '1' } }, doc), []);
});

test('an unlisted dependency fails', () => {
  assert.match(checkDeps({ dependencies: { lodash: '1' } }, doc).join(), /no row/);
});

test('a restricted package fails even as a dev dependency', () => {
  assert.match(checkDeps({ devDependencies: { '@sentry/react-native': '1' } }, doc).join(), /restricted/);
});
