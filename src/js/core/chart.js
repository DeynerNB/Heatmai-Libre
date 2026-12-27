// Mapa editado: cada beat tiene su momento en el video (ms) y su zona
export const MIN_GAP = 250; // entre dos luces cualesquiera (escritura BLE)
export const ZONE_GAP = 1200; // la misma zona necesita apagarse antes

// Reparte zonas a un mapa automático, sin repetir una usada hace poco
export function assignZones(times, random = Math.random) {
  const lastUse = [1, 2, 3, 4, 5, 6].map(zone => ({ zone, t: -Infinity }));
  return times.map(t => {
    let options = lastUse.filter(z => t - z.t >= ZONE_GAP);
    if (!options.length) options = [lastUse.reduce((a, b) => (a.t <= b.t ? a : b))];
    const pick = options[Math.floor(random() * options.length)];
    pick.t = t;
    return { t, zone: pick.zone };
  });
}

// Motivo por el que no cabe un beat ahí, o null si sí cabe
export function conflict(notes, note, ignore = note) {
  for (const other of notes) {
    if (other === ignore || other === note) continue;
    const gap = Math.abs(other.t - note.t);
    if (gap < MIN_GAP) return 'Muy cerca de otro beat (mínimo 0,25 s)';
    if (other.zone === note.zone && gap < ZONE_GAP) return 'Muy cerca de otro beat en la misma zona (mínimo 1,2 s)';
  }
  return null;
}

// Entrega cada beat cuando toca enviar su luz
export function createChart(notes, clock) {
  const sorted = [...notes].sort((a, b) => a.t - b.t);
  let index = 0;
  let previous = -Infinity;

  return {
    // lead: cuánto antes del beat se envía la luz (ms)
    due(now, lead) {
      const offset = clock.offset();
      if (offset === null) return null;
      const target = now - offset + lead;
      if (target < previous - 1000) index = 0; // el video retrocedió
      previous = target;
      while (index < sorted.length && sorted[index].t < target - 100) index++;
      if (index >= sorted.length || sorted[index].t > target) return null;
      return sorted[index++];
    },
  };
}
