// Juego con música: enciende cada luz antes del beat para golpear a tiempo
import { ZONES, TIMING } from '../config.js';
import { createTracker } from './judge.js';

export function createMusicMode({ light, tempo, onTargets, onResult }) {
  const zones = Object.keys(ZONES).map(Number);
  let run = null;

  function stop() {
    if (!run) return;
    clearInterval(run.ticker);
    run = null;
    onTargets([]);
  }

  function resolve(results) {
    for (const { zone, result } of results) {
      run.score[result]++;
      run.lit.delete(zone);
      onTargets([...run.lit]);
      onResult({ zone, result, score: run.score });
    }
  }

  function tick() {
    const now = performance.now();
    resolve(run.tracker.expire(now));
    const period = tempo.period(now);
    if (!period) return;
    const { level, lead, travelMs, tracker } = run;
    const beat = tempo.nextBeat(Math.max(now + lead - 30, run.last + (level.every - 0.5) * period));
    if (beat - lead > now) return;
    run.last = beat;
    const options = zones.filter(z => !tracker.has(z) && z !== run.zone);
    if (!options.length) return;
    const zone = options[Math.floor(Math.random() * options.length)];
    run.zone = zone;
    tracker.add(zone, now, now + travelMs * 1.5 + TIMING.reportMarginMs);
    run.lit.add(zone);
    onTargets([...run.lit]);
    light(zone, level.duration);
  }

  return {
    // lead: cuánto antes del beat se envía la luz (ms)
    start({ level, travelMs, lead }) {
      stop();
      run = {
        level, travelMs, lead, last: -Infinity, zone: null, lit: new Set(),
        tracker: createTracker(), score: { onTime: 0, early: 0, miss: 0 },
      };
      run.ticker = setInterval(tick, 20);
      return run.score;
    },
    setLead(lead) {
      if (run) run.lead = lead;
    },
    report(report) {
      if (run) resolve(run.tracker.report(report, performance.now()));
    },
    stop,
  };
}
