// Punto de entrada: une la máquina, los modos y la pantalla.
import { Session } from './core/session.js';
import { keepAwake } from './core/wake-lock.js';
import { BluetoothTransport } from './device/bluetooth.js';
import { Heatmai } from './device/heatmai.js';
import { createReactionMode } from './modes/reaction.js';
import { createRounds } from './modes/rounds.js';
import { createLab } from './ui/lab.js';
import { beep } from './ui/sound.js';
import { formatTime, showSummary } from './ui/summary.js';
import { $ } from './ui/dom.js';
import { createLog } from './ui/log.js';
import { createRing } from './ui/ring.js';

const machine = new Heatmai(new BluetoothTransport());
const session = new Session();
const ring = createRing($('ring'));
const log = createLog($('log'), $('copy-log'));

const PHASES = { prep: 'Prepárate', work: 'Round', rest: 'Descanso' };
let mode = null; // 'free' | 'rounds' | 'reaction' | null

const send = promise => promise.catch(error => log('Error: ' + error.message));

const reaction = createReactionMode({
  onTarget: zone => ring.target(zone),
  onScore(ms) { $('reaction-time').textContent = ms; },
  onEnd({ hits, average }) {
    finish('Reacción', [['Aciertos', hits], ['Promedio', average === null ? '–' : `${average} ms`]]);
  },
});

const rounds = createRounds({
  onPhase({ type }) {
    if (type === 'work') { session.resume(performance.now()); beep(1, 1200); }
    else { session.pause(performance.now()); if (type === 'rest') beep(2); }
  },
  onTick({ type, round, remaining }) {
    $('phase').textContent = type === 'work' ? `Round ${round}` : PHASES[type];
    $('time').textContent = formatTime(remaining * 1000);
  },
  onEnd() { beep(3); finish('Rounds terminados'); },
});

function render() {
  const now = performance.now();
  $('total').textContent = session.total;
  $('rate').textContent = session.perMinute(now);
  ring.counts(session.byZone);
  if (mode === 'free') $('time').textContent = formatTime(session.activeMs(now));
}

function summaryRows() {
  const now = performance.now();
  const zones = Object.entries(session.byZone).sort((a, b) => b[1] - a[1]);
  return [
    ['Golpes', session.total],
    ['Tiempo activo', formatTime(session.activeMs(now))],
    ['Golpes por minuto', session.perMinute(now)],
    ['Por zona', zones.map(([zone, count]) => `${zone}: ${count}`).join(', ') || '–'],
  ];
}

// Termina el modo actual y muestra el resumen
function finish(title, extra = []) {
  session.pause(performance.now());
  render();
  showSummary($('summary'), { title, rows: [...extra, ...summaryRows()] });
  halt();
}

function halt() {
  reaction.stop();
  rounds.stop();
  session.pause(performance.now());
  mode = null;
  $('phase').textContent = 'Listo';
  keepAwake(false);
}

function reset() {
  halt();
  session.reset();
  $('time').textContent = '0:00';
  $('reaction-time').textContent = '–';
  $('message').textContent = '';
  $('summary').hidden = true;
  render();
}

function begin(name) {
  reset();
  mode = name;
  keepAwake(true);
  send(machine.startFreeMode());
}

function setConnected(connected) {
  document.querySelectorAll('[data-needs-device]').forEach(b => { b.disabled = !connected; });
  $('connect').disabled = connected;
}

createLab(machine, { onStart: halt, log });

machine.on('log', log);
machine.on('hit', hit => {
  ring.flash(hit.zone);
  // En rounds solo cuentan los golpes durante el trabajo
  if (rounds.running && !rounds.working) return;
  if (mode === null) return;
  session.add(hit);
  reaction.hit(hit);
  render();
});
machine.on('reconnecting', attempt => {
  setConnected(false);
  $('connect').disabled = true;
  $('status').textContent = `Reconectando (${attempt}/3)…`;
});
machine.on('reconnected', () => {
  setConnected(true);
  $('status').textContent = 'Reconectado';
});
machine.on('disconnect', () => {
  halt();
  setConnected(false);
  $('status').textContent = 'Desconectado';
});

$('connect').onclick = async () => {
  $('connect').disabled = true;
  $('status').textContent = 'Conectando…';
  try {
    await machine.connect();
    setConnected(true);
    $('status').textContent = 'Conectado. Elige un modo';
  } catch (error) {
    setConnected(false);
    $('status').textContent = 'No se pudo conectar: ' + error.message;
    log(error.message);
  }
};

$('free').onclick = () => {
  begin('free');
  session.resume(performance.now());
  $('phase').textContent = 'Golpe libre';
};
$('start-rounds').onclick = () => {
  begin('rounds');
  beep();
  const number = (id, min) => Math.max(min, Math.floor(Number($(id).value)) || min);
  rounds.start({ rounds: number('rounds', 1), work: number('work', 10), rest: number('rest', 0) });
};
$('reaction').onclick = () => {
  begin('reaction');
  session.resume(performance.now());
  $('phase').textContent = 'Reacción';
  reaction.start();
};
$('stop').onclick = () => {
  if (mode) finish('Sesión detenida');
  send(machine.stop());
};
$('reset').onclick = reset;
setInterval(render, 500);
