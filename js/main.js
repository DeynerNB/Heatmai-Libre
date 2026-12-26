// Punto de entrada: une la máquina, los modos y la pantalla.
import { Session } from './core/session.js';
import { BluetoothTransport } from './device/bluetooth.js';
import { Heatmai } from './device/heatmai.js';
import { createReactionMode } from './modes/reaction.js';
import { $ } from './ui/dom.js';
import { createLog } from './ui/log.js';
import { createRing } from './ui/ring.js';

const machine = new Heatmai(new BluetoothTransport());
const session = new Session();
const ring = createRing($('ring'));
const log = createLog($('log'), $('copy-log'));

const reaction = createReactionMode({
  onTarget(zone) {
    ring.target(zone);
    if (zone && $('lights').checked) send(machine.lightZone(zone));
  },
  onScore(ms) { $('reaction-time').textContent = ms; },
  onEnd({ hits, average }) {
    $('message').textContent = hits ? `${hits} aciertos, promedio ${average} ms` : 'Sin aciertos';
  },
});

const send = promise => promise.catch(error => log('Error: ' + error.message));

function render() {
  $('total').textContent = session.total;
  $('rate').textContent = session.perMinute(performance.now());
  ring.counts(session.byZone);
}

function reset() {
  reaction.stop();
  session.reset();
  $('reaction-time').textContent = '–';
  $('message').textContent = '';
  render();
}

function setConnected(connected) {
  document.querySelectorAll('[data-needs-device]').forEach(b => { b.disabled = !connected; });
  $('connect').disabled = connected;
}

machine.on('log', log);
machine.on('hit', hit => {
  session.add(hit);
  ring.flash(hit.zone);
  reaction.hit(hit);
  render();
});
machine.on('disconnect', () => {
  reaction.stop();
  setConnected(false);
  $('status').textContent = 'Desconectado';
});

$('connect').onclick = async () => {
  $('connect').disabled = true;
  $('status').textContent = 'Conectando…';
  try {
    await machine.connect();
    setConnected(true);
    $('status').textContent = 'Conectado. ¡Pega!';
  } catch (error) {
    setConnected(false);
    $('status').textContent = 'No se pudo conectar: ' + error.message;
    log(error.message);
  }
};
$('free').onclick = () => { reset(); send(machine.startFreeMode()); };
$('reaction').onclick = () => { reset(); reaction.start(); };
$('reset').onclick = reset;
$('power-off').onclick = () => { reaction.stop(); send(machine.powerOff()); };
setInterval(render, 1000);
