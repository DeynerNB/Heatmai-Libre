// Envía luces de una en una y mide cuánto tarda el reporte. No hay que golpear.
import { median } from '../core/calibration.js';

export function createCalibration(machine, { samples = 3, timeoutMs = 4000 } = {}) {
  let cancelled = false;

  function measure(zone, duration) {
    return new Promise(resolve => {
      let off;
      const done = value => { clearTimeout(timer); off(); resolve(value); };
      const start = performance.now();
      const timer = setTimeout(() => done(null), timeoutMs);
      off = machine.on('report', () => done(performance.now() - start));
      machine.lightZone(zone, duration).catch(() => done(null));
    });
  }

  return {
    cancel() { cancelled = true; },
    async run(durations, onProgress) {
      cancelled = false;
      await machine.startLightMode();
      const result = {};
      for (const duration of durations) {
        const values = [];
        for (let i = 0; i < samples; i++) {
          await new Promise(resolve => setTimeout(resolve, 600));
          if (cancelled) return null;
          onProgress(duration, i + 1, samples);
          const value = await measure(i + 1, duration);
          if (value !== null) values.push(value);
        }
        if (values.length) result[duration] = Math.round(median(values));
      }
      return result;
    },
  };
}
