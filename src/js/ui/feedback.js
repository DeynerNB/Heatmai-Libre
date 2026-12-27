// Reacción en pantalla a cada golpe
import { $ } from './dom.js';

const COLORS = { onTime: '#5fd38d', early: '#e5637a' };

export function hitFeedback(result) {
  const color = COLORS[result];
  if (!color) return;
  $('score').animate(
    [{ scale: 1, color }, { scale: 1.6, color, offset: .3 }, { scale: 1, color: '#fff' }], { duration: 400 });
  // Borde de color, visible desde lejos
  $('flash').style.color = color;
  $('flash').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, easing: 'ease-out' });
}
