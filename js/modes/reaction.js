// Juego de reacción. Avisa a la app con callbacks; no conoce el HTML.
import { TIMING, ZONES } from '../config.js';

export function createReactionMode({ onTarget, onScore, onEnd }) {
  const zones = Object.keys(ZONES).map(Number);
  let times, target, since, nextTimer, endTimer;
  let running = false;

  function next() {
    const previous = target;
    target = null;
    onTarget(null);
    nextTimer = setTimeout(() => {
      const options = zones.filter(z => z !== previous);
      target = options[Math.floor(Math.random() * options.length)];
      since = performance.now();
      onTarget(target);
    }, 400 + Math.random() * 700);
  }

  function stop() {
    if (!running) return;
    running = false;
    clearTimeout(nextTimer);
    clearTimeout(endTimer);
    onTarget(null);
  }

  return {
    start() {
      stop();
      running = true;
      times = [];
      target = null;
      endTimer = setTimeout(() => {
        stop();
        const average = times.length
          ? Math.round(times.reduce((a, b) => a + b, 0) / times.length)
          : null;
        onEnd({ hits: times.length, average });
      }, TIMING.reactionDurationMs);
      next();
    },
    hit({ zone, time }) {
      if (!running || zone !== target) return;
      times.push(time - since);
      onScore(Math.round(time - since));
      next();
    },
    stop,
  };
}
