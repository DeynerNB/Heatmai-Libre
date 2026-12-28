// Punto de entrada: une la máquina y las pantallas.
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { favorites } from './core/library.js';
import { videoId } from './core/video-id.js';
import { BluetoothTransport } from './device/bluetooth.js';
import { Heatmai } from './device/heatmai.js';
import { NativeTransport } from './device/native-bluetooth.js';
import { SharedLink } from './native/shared-link.js';
import { deleteMap, listMaps } from './core/beat-map.js';
import { createConnection } from './screens/connection.js';
import { renderHome } from './screens/home.js';
import { createEditor } from './screens/editor.js';
import { createMaps } from './screens/maps.js';
import { createPlayScreen } from './screens/play.js';
import { createSearch } from './screens/search.js';
import { createSessionCard } from './screens/session.js';
import { createSettings } from './screens/settings.js';
import { $ } from './ui/dom.js';
import { createCountdown } from './ui/countdown.js';
import { ask, closeDialog, notify } from './ui/dialog.js';
import { applyIcons } from './ui/icons.js';
import { createLog } from './ui/log.js';
import { createMusicSource } from './ui/music-source.js';
import { createRouter } from './ui/router.js';

const native = Capacitor.isNativePlatform();
const machine = new Heatmai(native ? new NativeTransport() : new BluetoothTransport());
const log = createLog($('log'), $('copy-log'));
const send = promise => promise.catch(error => log('Error: ' + error.message));
applyIcons();

let play = null;
let session = null;
const countdown = createCountdown();
const source = native
  ? createMusicSource({ log, onBeat: now => play.beat(now), onStopped: () => play.finish() })
  : null;

let settings = null;
const connection = createConnection({
  machine,
  log,
  onLost() {
    session.stopReflex();
    play.finish();
    settings.cancel();
  },
});
play = createPlayScreen({
  machine, source, send, log, isConnected: connection.isConnected,
  onRepeat: () => router.show('player'),
  countdown,
  onGameStart: () => session.stopReflex(),
});
session = createSessionCard({ machine, send, play, countdown, isConnected: connection.isConnected });
settings = createSettings({
  machine,
  log,
  onDeviceUse: () => { session.stopReflex(); play.finish(); settings?.cancel(); },
});

const editor = createEditor({ log });
const maps = createMaps({
  async onEdit(id) {
    play.stop();
    if (await router.show('editor')) editor.open(id);
  },
});

const router = createRouter({
  canLeave: name => name !== 'editor' || editor.canLeave(),
  onLeave: name => { if (name === 'editor') editor.leave(); },
  onEnter(name) {
    if (name === 'home') renderHome(openSong);
    if (name === 'maps') maps.render();
    play.refresh();
    session.render();
  },
});

async function openSong(song) {
  if (await router.show('player')) play.open(song);
}

createSearch({ onPick: openSong });
$('mode-favorites').onclick = async () => {
  const ids = favorites().map(song => song.id);
  if (!ids.length) return notify('Todavía no tienes favoritos: toca el corazón de una canción');
  if (await router.show('player')) play.playQueue(ids);
};
$('mode-reflex').onclick = () => session.startReflex();
$('back').onclick = () => router.back();
$('now-playing').onclick = () => router.show('player');
$('maps-back').onclick = $('editor-back').onclick = () => router.back();
$('open-maps').onclick = () => router.show('maps');
$('delete-maps').onclick = async () => {
  const count = listMaps().length;
  if (!count) return notify('No hay mapas guardados');
  if (!await ask(`¿Borrar los ${count} mapas guardados? No se puede deshacer.`, 'Borrar')) return;
  play.finish();
  listMaps().forEach(deleteMap);
  play.refresh();
};

machine.on('log', log);
machine.on('report', report => play.report(report));

if (native) {
  SharedLink.addListener('shared', ({ text }) => {
    const id = videoId(text);
    if (id) openSong({ id });
    else notify('Eso no es un video de YouTube');
  });
  // Botón atrás del teléfono
  App.addListener('backButton', () => {
    if (closeDialog() || countdown.cancel()) return;
    if (!router.back()) App.minimizeApp();
  });
}

renderHome(openSong);
