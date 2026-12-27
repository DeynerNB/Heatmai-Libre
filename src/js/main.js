// Punto de entrada: une la máquina y las pantallas.
import { App } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import { videoId } from './core/video-id.js';
import { BluetoothTransport } from './device/bluetooth.js';
import { Heatmai } from './device/heatmai.js';
import { NativeTransport } from './device/native-bluetooth.js';
import { SharedLink } from './native/shared-link.js';
import { createConnection } from './screens/connection.js';
import { renderHome } from './screens/home.js';
import { createPlayScreen } from './screens/play.js';
import { createSearch } from './screens/search.js';
import { createSettings } from './screens/settings.js';
import { $ } from './ui/dom.js';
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
const source = native
  ? createMusicSource({ log, onBeat: now => play.beat(now), onStopped: () => play.finish() })
  : null;

let settings = null;
const connection = createConnection({
  machine,
  log,
  onLost() {
    play.finish();
    settings.cancel();
  },
});
play = createPlayScreen({ machine, source, send, log, isConnected: connection.isConnected });
settings = createSettings({
  machine,
  log,
  onDeviceUse: () => { play.finish(); settings?.cancel(); },
});

const router = createRouter({
  onEnter(name) {
    if (name === 'home') renderHome(openSong);
    play.refresh();
  },
});

function openSong(song) {
  router.show('player');
  play.open(song);
}

createSearch({ onPick: openSong });
$('back').onclick = () => router.back();
$('now-playing').onclick = () => router.show('player');

machine.on('log', log);
machine.on('report', report => play.report(report));

if (native) {
  SharedLink.addListener('shared', ({ text }) => {
    const id = videoId(text);
    if (id) openSong({ id });
    else alert('Eso no es un video de YouTube');
  });
  // Botón atrás del teléfono
  App.addListener('backButton', () => { if (!router.back()) App.minimizeApp(); });
}

renderHome(openSong);
