import { ZONES } from '../config.js';

export function createRing(container) {
  const elements = new Map();
  for (const [zone, degrees] of Object.entries(ZONES)) {
    const radians = degrees * Math.PI / 180;
    const element = document.createElement('div');
    element.className = 'zone';
    element.style.left = `${50 + 36 * Math.sin(radians)}%`;
    element.style.top = `${50 - 36 * Math.cos(radians)}%`;
    element.innerHTML = `<span>${zone}</span>`;
    container.appendChild(element);
    elements.set(Number(zone), element);
  }

  return {
    flash(zone, style = 'hit') {
      const element = elements.get(zone);
      element.classList.add(style);
      setTimeout(() => element.classList.remove(style), 250);
    },
    targets(zones) {
      elements.forEach((element, z) => element.classList.toggle('target', zones.includes(z)));
    },
  };
}
