import assert from 'node:assert/strict';
import { test } from 'node:test';

import { countLines, isChecked } from './check-file-length.mjs';

test('counts lines like wc', () => {
  assert.equal(countLines('a\nb\n'), 2);
  assert.equal(countLines('a\nb'), 2);
});

test('checks source files only', () => {
  assert.equal(isChecked('src/app/index.tsx'), true);
  assert.equal(isChecked('README.md'), false);
});
