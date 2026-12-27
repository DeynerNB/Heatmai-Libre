import test from 'node:test';
import assert from 'node:assert/strict';
import { isEdited, loadMap, saveChart } from '../src/js/core/beat-map.js';
import { assignZones, conflict, createChart, ZONE_GAP } from '../src/js/core/chart.js';
import { createMusicMode } from '../src/js/modes/music.js';

test('reparte zonas sin repetir una usada hace poco', () => {
  const notes = assignZones(Array.from({ length: 60 }, (_, i) => i * 333));
  notes.forEach((a, i) => notes.slice(i + 1).forEach(b => {
    if (a.zone === b.zone) assert.ok(b.t - a.t >= ZONE_GAP);
  }));
});

test('no deja poner beats demasiado juntos', () => {
  const notes = [{ t: 1000, zone: 1 }];
  assert.match(conflict(notes, { t: 1100, zone: 2 }), /0,25/);
  assert.match(conflict(notes, { t: 1800, zone: 1 }), /misma zona/);
  assert.equal(conflict(notes, { t: 1800, zone: 2 }), null);
  assert.equal(conflict(notes, { t: 1050, zone: 1 }, notes[0]), null);
});

test('el mapa editado se guarda y se lee con sus zonas', () => {
  const data = new Map();
  globalThis.localStorage = { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
  saveChart('v', [{ t: 2000, zone: 3 }, { t: 1000, zone: 5 }]);
  const map = loadMap('v');
  assert.equal(isEdited(map), true);
  assert.deepEqual(map.notes, [{ t: 1000, zone: 5 }, { t: 2000, zone: 3 }]);
  delete globalThis.localStorage;
});

test('el juego enciende justo las zonas del mapa, con anticipación', t => {
  t.mock.timers.enable({ apis: ['setInterval'] });
  let now = 10000;
  t.mock.method(performance, 'now', () => now);
  const chart = createChart([{ t: 2000, zone: 4 }, { t: 2500, zone: 2 }, { t: 3000, zone: 6 }], { offset: () => 10000 });
  const sent = [];
  const music = createMusicMode({ light: zone => sent.push([zone, now - 10000]), tempo: {}, onTargets() {}, onResult() {} });
  music.start({ level: { duration: 0x48, every: 4 }, travelMs: 1200, lead: 1200, chart });
  for (let i = 0; i < 200; i++) { now += 20; t.mock.timers.tick(20); }
  music.stop();
  assert.deepEqual(sent, [[4, 800], [2, 1300], [6, 1800]]);
});
