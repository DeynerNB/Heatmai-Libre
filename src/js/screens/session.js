// Tarjeta "Sesión actual" de Inicio y modo Reflejos
import { createSession } from '../core/session.js';
import { getSetting } from '../core/settings.js';
import { keepAwake } from '../core/wake-lock.js';
import { createReflex } from '../modes/reflex.js';
import { notify, openDialog, text } from '../ui/dialog.js';
import { $ } from '../ui/dom.js';
import { setIcon } from '../ui/icons.js';

const clock = ms => {
  const s = Math.floor(ms / 1000);
  const two = n => String(n).padStart(2, '0');
  return (s >= 3600 ? `${Math.floor(s / 3600)}:` : '') + `${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`;
};

export function createSessionCard({ machine, send, play, isConnected, countdown }) {
  const session = createSession({ weight: () => Number(getSetting('weight')) || 70 });
  const reflex = createReflex({ light: (zone, duration) => send(machine.lightZone(zone, duration)) });
  let reflexOn = false; // modo elegido, aunque esté en pausa
  let icon = null;

  const activity = () => (reflexOn
    ? { active: reflex.running(), mode: 'Reflejos' }
    : play.activity());

  function stopReflex() {
    if (!reflexOn) return;
    reflexOn = false;
    reflex.stop();
    keepAwake(false);
    send(machine.stop());
  }

  function showSummary({ elapsed, songs, calories }) {
    openDialog({
      content: [
        text('h2', 'Sesión terminada'),
        text('b', clock(elapsed), 'big'),
        ...(songs ? [text('p', `Canciones: ${songs}`)] : []),
        text('p', `Calorías (aprox.): ${calories}`),
      ],
      actions: [{ label: 'Cerrar', primary: true }],
    });
  }

  function render() {
    const view = session.current();
    $('session').hidden = !view;
    if (!view) return;
    const paused = view.paused || !activity().active;
    $('session-mode').textContent = `Modo: ${view.mode}`;
    $('session-time').textContent = clock(view.elapsed);
    $('session-songs').textContent = view.songs;
    $('session-songs-row').hidden = !view.songs;
    $('session-calories').textContent = view.calories;
    const name = paused ? 'play_arrow' : 'pause';
    if (name === icon) return;
    icon = name;
    setIcon($('session-pause'), name);
    $('session-pause').setAttribute('aria-label', paused ? 'Continuar sesión' : 'Pausar sesión');
  }

  function tick() {
    const ended = session.update(activity());
    if (ended) {
      stopReflex();
      showSummary(ended);
    }
    render();
  }

  $('session-pause').onclick = () => {
    if (activity().active) {
      session.pause();
      if (reflexOn) reflex.stop();
      else play.pause();
    } else {
      session.resume();
      if (reflexOn) reflex.start();
      else play.resume();
    }
    render();
  };

  $('session-stop').onclick = () => {
    const summary = session.stop();
    stopReflex();
    play.stop();
    render();
    if (summary) showSummary(summary);
  };

  setInterval(tick, 500);

  return {
    render,
    stopReflex,
    async startReflex() {
      if (!isConnected()) return notify('Conecta la máquina desde Inicio');
      if (reflex.running()) return;
      play.stop();
      if (!await countdown.run() || !isConnected()) return;
      await send(machine.startLightMode());
      reflexOn = true;
      reflex.start();
      session.begin('Reflejos');
      keepAwake(true);
      render();
    },
  };
}
