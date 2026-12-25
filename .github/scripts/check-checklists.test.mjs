import assert from 'node:assert/strict';
import { test } from 'node:test';

import { checkChecklist, contentHash } from './check-checklists.mjs';

const real = () => {
  const c = {
    id: 'c1',
    aircraft: 'Test Aircraft',
    title: 'Preflight',
    source: { document: 'Test POH', revision: 'A' },
    sections: [{ id: 's1', title: 'Cabin', items: [{ id: 'i1', challenge: 'Fuel', response: 'ON' }] }],
  };
  return { ...c, approval: { by: 'owner', date: '2026-01-01', sha256: contentHash(c) } };
};

test('a signed-off checklist passes', () => {
  assert.deepEqual(checkChecklist('c1.json', real()), []);
});

test('an edited item breaks the sign-off', () => {
  const c = real();
  c.sections[0].items[0].response = 'OFF';
  assert.match(checkChecklist('c1.json', c).join(), /changed since sign-off/);
});

test('a real aircraft needs a source and a sign-off', () => {
  const { source, approval, ...bare } = real();
  const problems = checkChecklist('c1.json', bare).join();
  assert.match(problems, /source/);
  assert.match(problems, /not signed off/);
});

test('a sample cannot carry a real aircraft name', () => {
  assert.match(checkChecklist('c1.json', { ...real(), sample: true }).join(), /SAMPLE/);
});

test('duplicate ids are reported', () => {
  const c = real();
  c.sections[0].items.push({ ...c.sections[0].items[0] });
  assert.match(checkChecklist('c1.json', c).join(), /duplicate id i1/);
});
