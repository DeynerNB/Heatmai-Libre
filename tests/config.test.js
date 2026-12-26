import test from 'node:test';
import assert from 'node:assert/strict';
import { lightPointOf } from '../js/config.js';

test('traduce cada zona a su punto de luz', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6].map(lightPointOf), [4, 5, 6, 1, 2, 3]);
});
