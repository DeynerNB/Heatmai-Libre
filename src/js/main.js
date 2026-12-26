// Punto de entrada: une la máquina, los modos y la pantalla.
import { Session } from './core/session.js';
import { loadTravelTimes, saveTravelTimes } from './core/calibration.js';
import { keepAwake } from './core/wake-lock.js';
import { Capacitor } from '@capacitor/core';
import { BluetoothTransport } from './device/bluetooth.js';
import { NativeTransport } from './device/native-bluetooth.js';
import { createMusicSource } from './ui/music-source.js';
import { Heatmai } from './device/heatmai.js';
import { createCalibration } from './modes/calibrate.js';
import { LEVELS } from './modes/levels.js';
import { createMusicMode } from './modes/music.js';
import { createReflexMode } from './modes/reflex.js';
import { createRounds } from './modes/rounds.js';
import { createLab } from './ui/lab.js';
import { beep } from './ui/sound.js';
import { formatTime, showSummary } from './ui/summary.js';
import { $ } from './ui/dom.js';
import { createLog } from './ui/log.js';
import { createRing } from './ui/ring.js';

const native = Capacitor.isNativePlatform();
const machine = new Heatmai(native ? new NativeTransport() : new BluetoothTransport());
const session = new Session();
const ring = createRing($('ring'));
const log = createLog($('log'), $('copy-log'));

const PHASES = { prep: 'Prepárate', work: 'Round', rest: 'Descanso' };
let mode = null; // 'free' | 'rounds' | 'reflex' | 'music' | null
let music = null; // solo en Android
let source = null;
let musicScore = null;

const send = promise => promise.catch(error => log('Error: ' + error.message));

const reflex = createReflexMode({
  light: (zone, duration) => send(machine.lightZone(zone, duration)),
  onTargets: zones => ring.targets(zones),
  onResult({ zone, result, score }) {
    $('on-time').textContent = score.onTime;
    if (result === 'miss') return;
    session.add({ zone });
    ring.flash(zone, result === 'early' ? 'early' : 'hit');
    render();
  },
  onEnd({ onTime, early, miss }) {
    finish(`Reflejos (${LEVELS[$('level').value].label})`, [['A tiempo', onTime], ['Adelantados', early], ['Fallados', miss]]);
    send(machine.stop());
  },
});

const calibration = createCalibration(machine);

function showCalibration() {
  const times = loadTravelTimes();
  $('calibration').textContent = Object.values(LEVELS)
    .map(level => `${level.label}: ${times[level.duration]} ms`).join('\n');
}

async function calibrate() {
  halt();
  $('calibrate').disabled = true;
  try {
    const result = await calibration.run(Object.values(LEVELS).map(l => l.duration),
      (duration, i, total) => { $('calibration').textContent = `Midiendo ${duration.toString(16)} (${i}/${total})…`; });
    if (result) saveTravelTimes({ ...loadTravelTimes(), ...result });
    showCalibration();
    const missing = result && Object.values(LEVELS).some(l => !(l.duration in result));
    if (missing) $('calibration').textContent += '\nAlgunas luces no respondieron';
  } catch (error) {
    log('Error: ' + error.message);
  }
  $('calibrate').disabled = false;
}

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
  calibration.cancel();
  music?.stop();
  reflex.stop();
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
  $('on-time').textContent = '–';
  $('message').textContent = '';
  $('summary').hidden = true;
  render();
}

function begin(name) {
  reset();
  mode = name;
  musicScore = null;
  keepAwake(true);
}

function setConnected(connected) {
  document.querySelectorAll('[data-needs-device]').forEach(b => { b.disabled = !connected; });
  $('connect').disabled = connected;
}

createLab(machine, { onStart: halt, log });

machine.on('log', log);
machine.on('hit', hit => {
  ring.flash(hit.zone);
  // En rounds solo cuentan los golpes durante el trabajo.
  // En música cuenta el veredicto de la máquina, no el golpe suelto.
  if (rounds.running && !rounds.working) return;
  if (mode === null || mode === 'music') return;
  session.add(hit);
  render();
});
machine.on('report', report => {
  reflex.report(report);
  music?.report(report);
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
  send(machine.startFreeMode());
  session.resume(performance.now());
  $('phase').textContent = 'Golpe libre';
};
$('start-rounds').onclick = () => {
  begin('rounds');
  send(machine.startFreeMode());
  beep();
  const number = (id, min) => Math.max(min, Math.floor(Number($(id).value)) || min);
  rounds.start({ rounds: number('rounds', 1), work: number('work', 10), rest: number('rest', 0) });
};
$('reaction').onclick = () => {
  begin('reflex');
  $('phase').textContent = 'Reflejos';
  const level = LEVELS[$('level').value];
  reflex.start({
    level,
    travelMs: loadTravelTimes()[level.duration],
    async prepare() {
      await send(machine.startLightMode());
      session.resume(performance.now());
    },
  });
};
$('stop').onclick = () => {
  if (mode === 'music' && musicScore) return finishMusic();
  if (mode) finish('Sesión detenida');
  send(machine.stop());
};
$('reset').onclick = reset;
$('calibrate').onclick = calibrate;
showCalibration();
function finishMusic() {
  const { onTime, early, miss } = musicScore;
  finish('Música', [['A tiempo', onTime], ['Adelantados', early], ['Fallados', miss]]);
  send(machine.stop());
}

if (native) {
  source = createMusicSource({ log, onStopped: () => { if (mode === 'music' && musicScore) finishMusic(); } });
  music = createMusicMode({
    light: (zone, duration) => send(machine.lightZone(zone, duration)),
    tempo: source.tempo,
    onTargets: zones => ring.targets(zones),
    onResult({ zone, result, score }) {
      $('on-time').textContent = score.onTime;
      if (result === 'miss') return;
      session.add({ zone });
      ring.flash(zone, result === 'early' ? 'early' : 'hit');
      render();
    },
  });
  // El ajuste se recuerda y se puede mover mientras se juega
  const offset = () => Number($('offset').value);
  const travel = () => loadTravelTimes()[LEVELS[$('level').value].duration];
  try { $('offset').value = localStorage.getItem('heatmai.offset') ?? 0; } catch { /* sin almacenamiento */ }
  $('offset-value').textContent = offset();
  $('offset').oninput = () => {
    $('offset-value').textContent = offset();
    try { localStorage.setItem('heatmai.offset', offset()); } catch { /* sin almacenamiento */ }
    music.setLead(travel() + offset());
  };
  $('play-music').onclick = async () => {
    if (!await source.start()) return;
    begin('music');
    $('phase').textContent = 'Música';
    await send(machine.startLightMode());
    if (mode !== 'music') return;
    session.resume(performance.now());
    const level = LEVELS[$('level').value];
    musicScore = music.start({ level, travelMs: travel(), lead: travel() + offset() });
  };
}
setInterval(render, 500);
