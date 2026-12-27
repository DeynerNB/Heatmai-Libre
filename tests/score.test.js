import test from 'node:test';
import assert from 'node:assert/strict';
import { createScore, getRecord } from '../src/js/core/score.js';

test('el combo se corta y el récord se guarda por nivel', () => {
  const data = new Map();
  globalThis.localStorage = { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
  const score = createScore('easy');
  ['onTime', 'onTime', 'onTime', 'early', 'onTime', 'miss'].forEach(score.add);
  assert.equal(score.best, 3);
  assert.equal(score.combo, 0);
  assert.equal(getRecord('easy'), 3);
  assert.equal(getRecord('hard'), 0);
  assert.equal(createScore('easy').record, 3);
  delete globalThis.localStorage;
});
