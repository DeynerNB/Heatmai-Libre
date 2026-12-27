// Punto de entrada: une la máquina, el juego y la pantalla.
import { Capacitor } from '@capacitor/core';
import { loadTravelTimes, saveTravelTimes } from './core/calibration.js';
import { createScore, getRecord } from './core/score.js';
import { keepAwake } from './core/wake-lock.js';
import { BluetoothTransport } from './device/bluetooth.js';
import { Heatmai } from './device/heatmai.js';
import { NativeTransport } from './device/native-bluetooth.js';
import { createCalibration } from './modes/calibrate.js';
import { LEVELS } from './modes/levels.js';
import { createMusicMode } from './modes/music.js';
import { createSong } from './modes/song.js';
import { deleteMap, loadMap } from './core/beat-map.js';
import { $ } from './ui/dom.js';
import { createLab } from './ui/lab.js';
import { createLog } from './ui/log.js';
import { createMusicSource } from './ui/music-source.js';
import { createPlayer } from './ui/player.js';
import { createSearch } from './ui/search.js';
import { videoId } from './core/video-id.js';
import { SharedLink } from './native/shared-link.js';
import { createRing } from './ui/ring.js';
import { showSummary } from './ui/summary.js';

const native = Capacitor.isNativePlatform();
const machine = new Heatmai(native ? new NativeTransport() : new BluetoothTransport());
const ring = createRing($('ring'));
const log = createLog($('log'), $('copy-log'));
const calibration = createCalibration(machine);

let playing = false;
let score = null; // puntuación de la partida actual
let source = null; // solo en Android
let music = null;
let player = null;
let song = null;
let videoLoaded = null;

const send = promise => promise.catch(error => log('Error: ' + error.message));
const offset = () => Number($('offset').value);
const travel = () => loadTravelTimes()[LEVELS[$('level').value].duration];

function render() {
  $('combo').textContent = score?.combo ?? 0;
  $('best').textContent = score?.best ?? 0;
  $('record').textContent = score?.record ?? getRecord($('level').value);
}

function showMap() {
  const saved = videoLoaded && loadMap(videoLoaded);
  $('map').hidden = !videoLoaded;
  $('map-status').textContent = saved ? 'Mapa guardado' : 'Sin mapa: juega la canción completa para crearlo';
  $('map-delete').hidden = !saved;
}

function setPlaying(on) {
  playing = on;
  $('play').textContent = on ? 'Terminar' : 'Jugar con música';
  $('level').disabled = on;
  keepAwake(on);
}

function halt() {
  calibration.cancel();
  music?.stop();
  setPlaying(false);
}

function finish() {
  if (!playing) return;
  halt();
  const newMap = song?.stop();
  showMap();
  send(machine.stop());
  if (!score) return; // se canceló antes de empezar
  showSummary($('summary'), {
    title: score.newRecord ? '¡Nuevo récord!' : 'Resultado',
    rows: [
      ['Combo más largo', score.best],
      [`Récord (${LEVELS[$('level').value].label})`, score.record],
      ['A tiempo', score.onTime],
      ['Adelantados', score.early],
      ['Fallados', score.miss],
      ...(newMap ? [['Mapa de la canción', 'guardado']] : []),
    ],
  });
}

async function play() {
  if (playing) return finish();
  // Con mapa no hace falta escuchar el audio
  if (!song.hasMap() && !await source.start()) return;
  halt();
  setPlaying(true);
  score = null;
  $('summary').hidden = true;
  render();
  await send(machine.startLightMode());
  if (!playing) return;
  const level = LEVELS[$('level').value];
  score = createScore($('level').value);
  song.start(); // si hay un video cargado, arranca desde el principio
  music.start({ level, travelMs: travel(), lead: travel() + offset() });
  render();
}

function showCalibration() {
  const times = loadTravelTimes();
  $('calibration').textContent = Object.values(LEVELS)
    .map(level => `${level.label}: ${times[level.duration]} ms`).join('\n');
}

async function calibrate() {
  finish();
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

function setConnected(connected) {
  document.querySelectorAll('[data-needs-device]').forEach(b => { b.disabled = !connected; });
  $('connect').disabled = connected;
}

createLab(machine, { onStart: finish, log });

machine.on('log', log);
machine.on('hit', hit => ring.flash(hit.zone));
machine.on('report', report => music?.report(report));
machine.on('reconnecting', attempt => {
  finish();
  setConnected(false);
  $('connect').disabled = true;
  $('status').textContent = `Reconectando (${attempt}/3)…`;
});
machine.on('reconnected', () => {
  setConnected(true);
  $('status').textContent = 'Reconectado';
});
machine.on('disconnect', () => {
  finish();
  halt();
  source?.stop();
  setConnected(false);
  $('status').textContent = 'Desconectado';
});

$('connect').onclick = async () => {
  $('connect').disabled = true;
  $('status').textContent = 'Conectando…';
  try {
    await machine.connect();
    setConnected(true);
    $('status').textContent = 'Conectado';
  } catch (error) {
    setConnected(false);
    $('status').textContent = 'No se pudo conectar: ' + error.message;
    log(error.message);
  }
};
$('disconnect').onclick = async () => {
  finish();
  $('disconnect').disabled = true;
  await machine.disconnect();
};
$('level').onchange = () => { score = null; render(); };
$('calibrate').onclick = calibrate;

// El ajuste se recuerda y se puede mover mientras se juega
try { $('offset').value = localStorage.getItem('heatmai.offset') ?? 0; } catch { /* sin almacenamiento */ }
$('offset-value').textContent = offset();
$('offset').oninput = () => {
  $('offset-value').textContent = offset();
  try { localStorage.setItem('heatmai.offset', offset()); } catch { /* sin almacenamiento */ }
  music?.setLead(travel() + offset());
};

if (native) {
  player = createPlayer({
    onEnded: finish,
    onLoad: id => { videoLoaded = id; showMap(); },
    log,
  });
  const search = createSearch({ onPick: id => { finish(); player.load(id); } });
  SharedLink.addListener('shared', ({ text }) => {
    const id = videoId(text);
    if (id) search.pick(id);
    else alert('Eso no es un video de YouTube');
  });
  source = createMusicSource({ log, onBeat: now => song.beat(now), onStopped: finish });
  $('map-delete').onclick = () => { finish(); deleteMap(videoLoaded); showMap(); };
  song = createSong({ player, liveTempo: source.tempo });
  music = createMusicMode({
    light: (zone, duration) => send(machine.lightZone(zone, duration)),
    tempo: song.tempo,
    onTargets: zones => ring.targets(zones),
    onResult({ zone, result }) {
      score.add(result);
      if (result !== 'miss') ring.flash(zone, result === 'early' ? 'early' : 'hit');
      render();
    },
  });
  $('play').onclick = play;
} else {
  $('game').hidden = true;
  $('web-notice').hidden = false;
}

showCalibration();
render();
