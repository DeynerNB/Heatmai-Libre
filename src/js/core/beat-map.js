// Mapa de una canción: en qué milisegundo del video cae cada beat
import { createTempo } from './tempo.js';

const KEY = 'heatmai.map.';
const WINDOW = 12;
const GAP = 3000; // tramo sin beats: no se rellena

// Con la canción entera se puede mirar antes y después de cada momento,
// así los cambios de velocidad no llegan con retraso como en vivo
export function buildGrid(times) {
  const beats = [...times].sort((a, b) => a - b).filter((t, i, all) => i === 0 || t - all[i - 1] > 150);
  const grid = [];
  if (beats.length < WINDOW) return grid;

  let time = beats[0];
  let index = 0;
  while (time <= beats.at(-1)) {
    while (index < beats.length - 1 && beats[index] < time) index++;
    if (beats[index] - time > GAP) { time = beats[index]; continue; }

    const start = Math.max(0, Math.min(index - WINDOW / 2, beats.length - WINDOW));
    const tempo = createTempo(WINDOW);
    const near = beats.slice(start, start + WINDOW);
    near.forEach(tempo.add);
    const period = tempo.period(near.at(-1));
    if (!period) { time += 500; continue; }

    const beat = tempo.nextBeat(time);
    grid.push(Math.round(beat));
    time = beat + period * 0.6;
  }
  return grid;
}

// YouTube actualiza la posición a saltos; esto la estima entre uno y otro
export function createVideoClock() {
  let samples = [];
  let last = null;

  return {
    // seconds: posición que informa el reproductor, o null si no está sonando
    update(now, seconds) {
      if (seconds === null) { samples = []; last = null; return; }
      if (seconds === last) return;
      last = seconds;
      const sample = now - seconds * 1000;
      if (samples.length && Math.abs(sample - samples.at(-1)) > 1000) samples = []; // saltó
      samples = [...samples, sample].slice(-9);
    },
    // Diferencia entre el reloj de la app y el del video, o null
    offset() {
      if (samples.length < 2) return null;
      return [...samples].sort((a, b) => a - b)[Math.floor(samples.length / 2)];
    },
  };
}

// Se usa igual que el tempo en vivo, pero leyendo del mapa
export function createMapTempo(grid, clock) {
  const firstFrom = time => {
    let low = 0;
    let high = grid.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      if (grid[middle] < time) low = middle + 1; else high = middle;
    }
    return low;
  };

  return {
    period(now) {
      const offset = clock.offset();
      if (offset === null) return null;
      const i = Math.min(Math.max(firstFrom(now - offset), 1), grid.length - 1);
      return Math.min(grid[i] - grid[i - 1], 750);
    },
    nextBeat(from) {
      const offset = clock.offset();
      const beat = grid[firstFrom(from - offset)];
      return beat === undefined ? Infinity : beat + offset;
    },
  };
}

export function loadMap(id) {
  try {
    const data = JSON.parse(localStorage.getItem(KEY + id));
    return data && !Array.isArray(data) ? readNotes(data) : data;
  } catch { return null; }
}

export function saveMap(id, grid) {
  try { localStorage.setItem(KEY + id, JSON.stringify(grid)); return true; }
  catch { return false; }
}

// Un mapa automático es una lista de tiempos; uno editado trae además las zonas
export const isEdited = map => Boolean(map) && !Array.isArray(map);

const readNotes = data => ({ notes: data.notes.map(([t, zone]) => ({ t, zone })) });

export function saveChart(id, notes) {
  const sorted = [...notes].sort((a, b) => a.t - b.t).map(n => [Math.round(n.t), n.zone]);
  return saveMap(id, { notes: sorted });
}

export function listMaps() {
  try { return Object.keys(localStorage).filter(k => k.startsWith(KEY)).map(k => k.slice(KEY.length)); }
  catch { return []; }
}

export function deleteMap(id) {
  try { localStorage.removeItem(KEY + id); } catch { /* sin almacenamiento */ }
}
