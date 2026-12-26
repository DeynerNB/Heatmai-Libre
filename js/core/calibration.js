// Cuánto tarda la máquina en reportar cada luz, según su duración (ms)
const KEY = 'heatmai.calibration';
const DEFAULTS = { [0x48]: 1200, [0x37]: 900, [0x25]: 600 }; // 0x48 medido; el resto, estimado

export const median = values => {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
};

export function loadTravelTimes() {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY)) }; }
  catch { return { ...DEFAULTS }; }
}

export function saveTravelTimes(times) {
  try { localStorage.setItem(KEY, JSON.stringify(times)); } catch { /* sin almacenamiento */ }
}
