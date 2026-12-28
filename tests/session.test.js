import test from 'node:test';
import assert from 'node:assert/strict';
import { createReflex, STEP } from '../src/js/modes/reflex.js';
import { createSession } from '../src/js/core/session.js';

function setup() {
  let t = 0;
  const session = createSession({ now: () => t, weight: () => 70 });
  // Avanza el tiempo como el reloj de la app, cada medio segundo
  const run = (seconds, activity) => {
    let ended = null;
    for (let i = 0; i < seconds * 2; i++) {
      t += 500;
      ended = session.update(activity) ?? ended;
    }
    return ended;
  };
  return { session, run };
}

const playing = { active: true, mode: 'Canción', song: 'a' };
const idle = { active: false, mode: 'Canción', song: 'a' };

test('empieza solo después de 10 segundos jugando', () => {
  const { session, run } = setup();
  run(9, playing);
  assert.equal(session.current(), null);
  run(2, playing);
  assert.equal(session.current().songs, 1);
  run(50, playing);
  assert.ok(session.current().elapsed >= 59000);
  assert.equal(session.current().calories, 6); // 5,5 MET × 70 kg × 1 min
});

test('cuenta cada canción una vez, pasados 10 segundos', () => {
  const { session, run } = setup();
  run(20, playing);
  run(5, { ...playing, song: 'b' });
  assert.equal(session.current().songs, 1);
  run(10, { ...playing, song: 'b' });
  run(20, playing);
  assert.equal(session.current().songs, 2);
});

test('se cierra sola a los 2 minutos sin actividad y no cuenta la espera', () => {
  const { session, run } = setup();
  run(30, playing);
  assert.equal(run(110, idle), null);
  const summary = run(15, idle);
  assert.ok(summary.elapsed >= 29000 && summary.elapsed <= 30500);
  assert.equal(session.current(), null);
});

test('la pausa detiene el reloj, aunque el video tarde en pararse', () => {
  const { session, run } = setup();
  run(30, playing);
  session.pause();
  run(1, playing);
  assert.equal(session.current().paused, true);
  const frozen = session.current().elapsed;
  run(60, idle);
  assert.equal(session.current().elapsed, frozen);
  run(5, playing);
  assert.equal(session.current().paused, false);
  assert.ok(session.stop().elapsed < frozen + 6000);
});

test('Reflejos abre la sesión enseguida y sin canciones', () => {
  const { session } = setup();
  session.begin('Reflejos');
  assert.equal(session.current().mode, 'Reflejos');
  assert.equal(session.current().songs, 0);
});

test('seguidillas de 2 a 5 luces sin repetir zona', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  for (const [value, size] of [[0, 2], [.999, 5]]) {
    const zones = [];
    const reflex = createReflex({ light: zone => zones.push(zone), random: () => value });
    reflex.start();
    for (let i = 1; i < size; i++) t.mock.timers.tick(STEP);
    t.mock.timers.tick(STEP);
    assert.equal(zones.length, size);
    assert.equal(new Set(zones).size, size);
    reflex.stop();
    t.mock.timers.tick(10000);
    assert.equal(zones.length, size);
  }
});
