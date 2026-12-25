import assert from 'node:assert/strict';
import { test } from 'node:test';

import { checkText } from './check-conventions.mjs';

const rules = (text, path = 'src/a.ts') => checkText(path, text).map((v) => v.rule);

test('clean source passes', () => {
  assert.deepEqual(rules('// Why only.\nexport const a = 1;\n'), []);
});

test('dashes and filler words fail', () => {
  assert.deepEqual(rules('const a = "one \u2014 two";'), ['dash']);
  assert.deepEqual(rules('const a = "seamless";'), ['ai-tell-word']);
});

test('a certification claim fails, the reference notice does not', () => {
  assert.deepEqual(rules('const a = "FAA approved";'), ['certification-claim']);
  assert.deepEqual(rules('const a = "not a certified or approved source";'), []);
});

test('stacked and block comments fail', () => {
  assert.deepEqual(rules('// one\n// two\n// three\n'), ['stacked-comment']);
  assert.deepEqual(rules('/* prose here */\n'), ['block-comment']);
});
