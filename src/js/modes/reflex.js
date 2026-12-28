// Modo Reflejos: seguidillas de 2 a 5 luces rápidas, con una pausa entre ellas
export const STEP = 400; // ms entre luces de una seguidilla
const DURATION = 0x25; // la luz más rápida probada

export function createReflex({ light, random = Math.random }) {
  let timer = null;

  function burst() {
    const zones = [1, 2, 3, 4, 5, 6];
    let left = 2 + Math.floor(random() * 4);
    const next = () => {
      light(zones.splice(Math.floor(random() * zones.length), 1)[0], DURATION);
      timer = --left ? setTimeout(next, STEP) : setTimeout(burst, 1000 + random() * 1000);
    };
    next();
  }

  function stop() {
    clearTimeout(timer);
    timer = null;
  }

  return {
    start() {
      stop();
      burst();
    },
    stop,
    running: () => timer !== null,
  };
}
