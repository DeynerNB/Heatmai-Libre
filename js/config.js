export const DEVICE = {
  namePrefixes: ['HEATMAI', 'Heatmai'],
  service: 0xffe0,
  notify: 0xffe1,
  write: 0xffe2,
};

// Luces y sensores: 1 arriba y sigue como el reloj. Valor: grados en pantalla.
export const ZONES = { 1: 0, 2: 60, 3: 120, 4: 180, 5: 240, 6: 300 };

export const TIMING = {
  writeGapMs: 250,
  hitDebounceMs: 150,
  reflexDurationMs: 30000,
  reportMarginMs: 800,
};
