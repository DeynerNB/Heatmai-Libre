// Cuenta 3, 2, 1 antes de que arranque la canción. Tocar la pantalla la cancela
import { $ } from './dom.js';

export function createCountdown({ onCancel }) {
  let timer = null;
  let done = null;

  function end(completed) {
    if (!done) return false;
    clearTimeout(timer);
    $('countdown').hidden = true;
    const resolve = done;
    done = null;
    resolve(completed);
    return true;
  }

  $('countdown').onclick = () => onCancel();

  return {
    // Resuelve true al llegar a cero, false si se canceló
    run(from = 3) {
      end(false);
      return new Promise(resolve => {
        done = resolve;
        const step = n => {
          if (!n) return end(true);
          $('countdown-number').textContent = n;
          $('countdown-number').animate(
            [{ scale: 1.6, opacity: 0 }, { scale: 1, opacity: 1 }], { duration: 250, easing: 'ease-out' });
          timer = setTimeout(step, 1000, n - 1);
        };
        $('countdown').hidden = false;
        step(from);
      });
    },
    cancel: () => end(false),
    running: () => Boolean(done),
  };
}
