// Laboratorio: pruebas manuales de luces y modos
import { lightPointOf } from '../config.js';
import { $ } from './dom.js';

export function createLab(machine, { onStart, log }) {
  const run = action => () => { onStart(); action().catch(e => log('Error: ' + e.message)); };
  $('lab-light-mode').onclick = run(() => machine.startLightMode());
  $('lab-free-mode').onclick = run(() => machine.startFreeMode());
  const points = $('lab-points');
  for (let point = 1; point <= 6; point++) {
    const button = document.createElement('button');
    button.textContent = point;
    button.dataset.needsDevice = '';
    button.disabled = true;
    button.onclick = run(() => machine.lightZone(lightPointOf(point), Number($('lab-duration').value)));
    points.append(button);
  }
  machine.on('report', report => {
    $('lab-report').textContent =
      `A tiempo: ${report.onTime.join(' ')}\nAdelantados: ${report.early.join(' ')}\nCombo: ${report.combo} (máx. ${report.maxCombo})`;
  });
}
