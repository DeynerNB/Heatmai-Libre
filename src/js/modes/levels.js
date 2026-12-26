// Ajustes de cada nivel. duration: byte de la luz; burst: luces a la vez;
// every: en el juego con música, una luz cada cuántos beats.
export const LEVELS = {
  easy:   { label: 'Fácil',   duration: 0x48, burst: 1, every: 4, pause: [500, 900] },
  medium: { label: 'Medio',   duration: 0x37, burst: 1, every: 2, pause: [200, 400] },
  hard:   { label: 'Difícil', duration: 0x25, burst: 2, every: 1, pause: [100, 300] },
};
