import assert from 'node:assert/strict';
import { test } from 'node:test';

import { collect } from './check-audit.mjs';

test('keeps only high and critical advisories', () => {
  const via = (severity, id) => ({ severity, url: `https://github.com/advisories/${id}` });
  const report = { vulnerabilities: { a: { via: [via('high', 'GHSA-1'), via('moderate', 'GHSA-2'), 'b'] } } };
  assert.deepEqual([...collect(report)], ['GHSA-1']);
});

test('a broken report is not a pass', () => {
  assert.throws(() => collect({ error: { code: 'ENOLOCK' } }));
  assert.throws(() => collect({}));
});
