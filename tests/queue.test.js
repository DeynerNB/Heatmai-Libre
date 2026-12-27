import test from 'node:test';
import assert from 'node:assert/strict';
import { createQueue } from '../src/js/core/queue.js';

test('avanza y retrocede sin salirse de la cola', () => {
  const queue = createQueue(['a', 'b', 'c']);
  assert.equal(queue.previous(), null);
  assert.equal(queue.next(), 'b');
  assert.equal(queue.next(), 'c');
  assert.equal(queue.next(), null);
  assert.equal(queue.previous(), 'b');
  assert.equal(queue.position(), 2);
});

test('al mezclar no se repite ni se pierde ninguna, y se puede volver al orden', () => {
  const ids = ['a', 'b', 'c', 'd', 'e'];
  const queue = createQueue(ids);
  queue.next();
  queue.toggleShuffle();
  assert.equal(queue.current(), 'b');
  const seen = [queue.current()];
  while (queue.hasNext()) seen.push(queue.next());
  assert.deepEqual([...seen].sort(), ids);
  const last = queue.current();
  queue.toggleShuffle();
  assert.equal(queue.current(), last);
  assert.equal(queue.position(), ids.indexOf(last) + 1);
});
