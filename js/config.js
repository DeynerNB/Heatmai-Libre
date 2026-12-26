export const DEVICE = {
  namePrefixes: ['HEATMAI', 'Heatmai'],
  service: 0xffe0,
  notify: 0xffe1,
  write: 0xffe2,
};

// Zonas con la máquina bien montada: 1 arriba y sigue como el reloj.
// Los sensores usan esta numeración. Valor: grados en pantalla.
export const ZONES = { 1: 0, 2: 60, 3: 120, 4: 180, 5: 240, 6: 300 };

// Las luces numeran empezando 3 posiciones más adelante (arriba es el punto 4)
export const lightPointOf = zone => ((zone + 2) % 6) + 1;

export const TIMING = {
  writeGapMs: 250,
  hitDebounceMs: 150,
  reactionDurationMs: 30000,
};
