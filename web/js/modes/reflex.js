// Reflejos: enciende zonas según el nivel y cuenta el veredicto de la máquina.
import { ZONES, TIMING } from '../config.js';
import { createTracker } from './judge.js';

export function createReflexMode({ light, onTargets, onResult, onEnd }) {
  const zones = Object.keys(ZONES).map(Number);
  let run = null;

  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

  function stop() {
    if (!run) return;
    clearInterval(run.ticker);
    run = null;
    onTargets([]);
  }

  function resolve(current, results) {
    for (const { zone, result } of results) {
      current.score[result]++;
      current.lit.delete(zone);
      onTargets([...current.lit]);
      onResult({ zone, result, score: current.score });
    }
  }

  async function sendBurst(current) {
    const { level, travelMs, tracker } = current;
    for (let i = 0; i < level.burst && run === current; i++) {
      const options = zones.filter(z => !tracker.has(z) && !current.last.includes(z));
      const zone = options[Math.floor(Math.random() * options.length)];
      current.last = [...current.last, zone].slice(-level.burst);
      const sent = performance.now();
      tracker.add(zone, sent, sent + travelMs * 1.5 + TIMING.reportMarginMs);
      current.lit.add(zone);
      onTargets([...current.lit]);
      await light(zone, level.duration);
    }
  }

  async function loop(current) {
    while (run === current) {
      const [min, max] = current.level.pause;
      await sleep(min + Math.random() * (max - min));
      if (run !== current) return;
      if (performance.now() >= current.end) break;
      await sendBurst(current);
      while (run === current && current.tracker.size > 0) await sleep(50);
    }
    if (run !== current) return;
    stop();
    onEnd(current.score);
  }

  return {
    async start({ level, travelMs, prepare }) {
      stop();
      const current = {
        level, travelMs, last: [], lit: new Set(), tracker: createTracker(),
        score: { onTime: 0, early: 0, miss: 0 },
      };
      run = current;
      await prepare();
      if (run !== current) return;
      current.end = performance.now() + TIMING.reflexDurationMs;
      current.ticker = setInterval(() => resolve(current, current.tracker.expire(performance.now())), 50);
      loop(current);
    },
    report(report) {
      if (!run) return;
      resolve(run, run.tracker.report(report, performance.now(), { missOnReport: run.level.burst === 1 }));
    },
    stop,
  };
}
