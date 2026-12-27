import test from 'node:test';
import assert from 'node:assert/strict';
import { createSong } from '../src/js/modes/song.js';

test('graba la canción completa y después usa el mapa', t => {
  const data = new Map();
  globalThis.localStorage = { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v), removeItem: k => data.delete(k) };
  t.mock.timers.enable({ apis: ['setInterval'] });
  let now = 1000;
  let seconds = 0;
  t.mock.method(performance, 'now', () => now);
  const player = { id: () => 'v', position: () => seconds, duration: () => 20, restart() { seconds = 0; } };
  const song = createSong({ player, liveTempo: { period: () => null } });

  song.start();
  for (let i = 1; i <= 1000; i++) {
    now += 20; seconds = i * 0.02; t.mock.timers.tick(20);
    if (i % 25 === 0) song.beat(now);
  }
  assert.equal(song.stop(), true);
  assert.equal(song.hasMap(), true);

  song.start();
  for (let i = 1; i <= 100; i++) { now += 20; seconds = i * 0.02; t.mock.timers.tick(20); }
  assert.ok(Math.abs(song.tempo.period(now) - 500) < 20);
  assert.equal(song.stop(), false);
  delete globalThis.localStorage;
});
