export const DEVICE = {
  namePrefixes: ['HEATMAI', 'Heatmai'],
  service: 0xffe0,
  notify: 0xffe1,
  write: 0xffe2,
};

// Posición de cada zona en grados (0 = arriba, sentido del reloj)
export const ZONES = { 4: 0, 5: 60, 6: 120, 1: 180, 2: 240, 3: 300 };

export const TIMING = {
  writeGapMs: 250,
  hitDebounceMs: 150,
  reactionDurationMs: 30000,
};
