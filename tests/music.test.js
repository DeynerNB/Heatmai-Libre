import test from 'node:test';
import assert from 'node:assert/strict';
import { createTempo } from '../src/js/core/tempo.js';
import { createMusicMode } from '../src/js/modes/music.js';

const feed = times => {
  const tempo = createTempo();
  times.forEach(t => tempo.add(t));
  return tempo;
};

test('encuentra el tempo con ruido y beats perdidos', () => {
  const jitter = [0, 12, -9, 6, -14, 8, 3, -5, 11, -7];
  const times = [0, 1, 2, 4, 5, 6, 8, 9, 11, 12].map((n, i) => 1000 + n * 500 + jitter[i]);
  const tempo = feed(times);
  const now = times.at(-1);
  assert.ok(Math.abs(tempo.period(now) - 500) < 10);
  assert.ok(Math.abs(tempo.nextBeat(now + 100) - 7500) < 20);
});

test('sin música no hay tempo', () => {
  const tempo = feed([0, 500, 1000, 1500, 2000, 2500, 3000]);
  assert.equal(tempo.period(7000), null);
});

test('envía las luces antes del beat y según el nivel', t => {
  t.mock.timers.enable({ apis: ['setInterval'] });
  let now = 3000;
  t.mock.method(performance, 'now', () => now);
  const tempo = feed([0, 500, 1000, 1500, 2000, 2500, 3000]);
  const sent = [];
  const music = createMusicMode({ light: () => sent.push(now), tempo, onTargets() {}, onResult() {} });
  music.start({ level: { every: 2, duration: 0x37 }, travelMs: 900, lead: 900 });
  for (let i = 0; i < 150; i++) { now += 20; t.mock.timers.tick(20); tempo.add(Math.floor(now / 500) * 500); }
  music.stop();
  assert.ok(sent.length >= 2);
  for (const time of sent) {
    const off = (time + 900) % 500;
    assert.ok(Math.min(off, 500 - off) <= 40, `luz fuera de beat: ${time}`);
  }
});

test('al pausar deja de haber tempo y luego se vuelve a medir', () => {
  const tempo = createTempo();
  for (let t = 0; t <= 3000; t += 20) {
    tempo.hear(t);
    if (t % 500 === 0) tempo.add(t);
  }
  assert.ok(tempo.period(3100));
  assert.equal(tempo.period(3400), null);
  tempo.hear(8000);
  assert.equal(tempo.period(8000), null);
});

test('sigue un cambio de velocidad en pocos segundos', () => {
  const tempo = createTempo();
  let time = 0;
  for (let i = 0; i < 20; i++) tempo.add(time += 500);
  for (let i = 0; i < 8; i++) tempo.add(time += 430);
  assert.ok(Math.abs(tempo.period(time) - 430) < 10);
});
