// Estima el tempo a partir de los beats detectados, para adelantarse a ellos
// Solo mira los últimos beats: menos beats sigue antes los cambios, más aguanta el ruido
const MIN = 333; // 180 BPM
const MAX = 750; // 80 BPM
const TOLERANCE = 25;
const SILENCE = 3000; // sin beats
const QUIET = 350; // sin sonido: la música está en pausa

// Un intervalo de dos o tres beats equivale a uno de un beat
function fold(interval) {
  for (const parts of [1, 2, 3, 4]) {
    const value = interval / parts;
    if (value >= MIN && value < MAX) return value;
  }
  return interval * 2 >= MIN && interval * 2 < MAX ? interval * 2 : null;
}

export function createTempo(size = 10) {
  let beats = [];
  let period = null;
  let anchor = 0;
  let heard = null; // último momento con sonido

  function update() {
    if (beats.length < 6) return;
    const values = [];
    for (let i = 0; i < beats.length; i++) {
      for (let j = i + 1; j <= i + 2 && j < beats.length; j++) {
        const value = fold(beats[j] - beats[i]);
        if (value) values.push(value);
      }
    }
    let best = [];
    for (const value of values) {
      const near = values.filter(v => Math.abs(v - value) <= TOLERANCE);
      if (near.length > best.length) best = near;
    }
    if (best.length < values.length * 0.35) return; // sin un tempo claro
    period = best.reduce((a, b) => a + b, 0) / best.length;

    // Fase: promedio circular de los beats dentro del periodo
    let x = 0;
    let y = 0;
    const last = beats.at(-1);
    for (const beat of beats) {
      const angle = ((beat - last) / period) * 2 * Math.PI;
      x += Math.cos(angle);
      y += Math.sin(angle);
    }
    anchor = last + (Math.atan2(y, x) / (2 * Math.PI)) * period;
  }

  return {
    // Se llama mientras haya sonido; tras una pausa se vuelve a medir
    hear(time) {
      if (heard !== null && time - heard > QUIET) { beats = []; period = null; }
      heard = time;
    },
    add(time) {
      if (beats.length && time - beats.at(-1) > SILENCE) { beats = []; period = null; }
      beats = [...beats, time].slice(-size);
      update();
    },
    // Periodo en ms, o null si no hay tempo o la música paró
    period(now) {
      const paused = heard !== null && now - heard > QUIET;
      return period && !paused && now - beats.at(-1) <= SILENCE ? period : null;
    },
    // Primer beat previsto desde el momento indicado
    nextBeat: from => anchor + Math.ceil((from - anchor) / period) * period,
    reset() { beats = []; period = null; heard = null; },
  };
}
