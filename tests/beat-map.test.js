import test from 'node:test';
import assert from 'node:assert/strict';
import { buildGrid, createMapTempo, createVideoClock } from '../src/js/core/beat-map.js';

const song = () => {
  const real = [];
  let time = 1000;
  for (let i = 0; i < 40; i++) real.push(time += 500);
  for (let i = 0; i < 40; i++) real.push(time += 430);
  return real;
};

test('el mapa completa beats perdidos y sigue el cambio de velocidad', () => {
  const real = song();
  const jitter = [0, 12, -9, 6, -14, 8, -5];
  const heard = real.filter((_, i) => i % 6 !== 3).map((t, i) => t + jitter[i % 7]);
  const grid = buildGrid(heard);
  const near = real.slice(2, -2).filter(t => grid.some(g => Math.abs(g - t) < 40));
  assert.ok(near.length >= (real.length - 4) * 0.9, `solo ${near.length}`);
});

test('el reloj estima la posición aunque llegue a saltos', () => {
  const clock = createVideoClock();
  for (let now = 5000; now < 8000; now += 20) clock.update(now, Math.floor((now - 5000) / 250) / 4);
  assert.ok(Math.abs(clock.offset() - 5000) <= 20);
  clock.update(8000, null);
  assert.equal(clock.offset(), null);
});

test('lee los beats del mapa en la hora de la app', () => {
  const clock = { offset: () => 10000 };
  const tempo = createMapTempo([500, 1000, 1500], clock);
  assert.equal(tempo.nextBeat(10600), 11000);
  assert.equal(tempo.nextBeat(12000), Infinity);
  assert.equal(tempo.period(10600), 500);
});
