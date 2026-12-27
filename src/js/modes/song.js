// Decide de dónde salen los beats: del mapa guardado o de escuchar en vivo.
// Mientras se escucha un video, va anotando los beats para crear su mapa.
import { buildGrid, createMapTempo, createVideoClock, isEdited, loadMap, saveMap } from '../core/beat-map.js';
import { createChart } from '../core/chart.js';

export function createSong({ player, liveTempo }) {
  const clock = createVideoClock();
  let active = liveTempo;
  let chart = null; // solo con un mapa editado
  let recording = null; // { id, beats, reached }
  let ticker = null;

  function tick() {
    const seconds = player.position();
    clock.update(performance.now(), seconds);
    // Solo cuenta lo oído de corrido: ignora saltos y la posición anterior al reinicio
    if (recording && seconds !== null && seconds - recording.reached < 2) {
      recording.reached = Math.max(recording.reached, seconds);
    }
  }

  return {
    // Lo que usa el juego para saber cuándo cae cada beat
    tempo: {
      // Con el video en pausa no hay beats
      period: now => (player.id() && player.position() === null ? null : active.period(now)),
      nextBeat: from => active.nextBeat(from),
    },
    hasMap: () => Boolean(loadMap(player.id())),
    chart: () => chart,
    start() {
      const id = player.id();
      const map = id && loadMap(id);
      chart = isEdited(map) ? createChart(map.notes, clock) : null;
      active = map && !chart ? createMapTempo(map, clock) : liveTempo;
      recording = id && !map ? { id, beats: [], reached: 0 } : null;
      clock.update(0, null);
      if (id) {
        player.restart();
        ticker = setInterval(tick, 20);
      }
    },
    beat(now) {
      const offset = clock.offset();
      if (recording && offset !== null) recording.beats.push(now - offset);
    },
    // Devuelve true si guardó un mapa nuevo
    stop() {
      clearInterval(ticker);
      const done = recording;
      recording = null;
      if (!done) return false;
      const duration = player.duration();
      // Solo vale si se oyó casi toda la canción
      const complete = duration > 0 && done.reached > duration * 0.9 && done.beats.length > duration * 0.5;
      if (!complete) return false;
      const grid = buildGrid(done.beats);
      return grid.length > 0 && saveMap(done.id, grid);
    },
  };
}
