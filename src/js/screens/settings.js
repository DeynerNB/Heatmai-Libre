// Ajustes: preferencias, calibración, laboratorio y clave
import { loadTravelTimes, saveTravelTimes } from '../core/calibration.js';
import { getSetting, setSetting } from '../core/settings.js';
import { createCalibration } from '../modes/calibrate.js';
import { LEVELS } from '../modes/levels.js';
import { $ } from '../ui/dom.js';
import { createLab } from '../ui/lab.js';

export function createSettings({ machine, log, onDeviceUse }) {
  const calibration = createCalibration(machine);

  const bind = (element, name, fallback) => {
    element.value = getSetting(name, fallback);
    element.onchange = () => setSetting(name, element.value.trim());
  };
  bind($('user-name'), 'name', '');
  bind($('weight'), 'weight', 70);
  bind($('default-level'), 'level', 'easy');
  bind($('api-key'), 'apiKey', '');
  $('default-level').onchange = () => {
    setSetting('level', $('default-level').value);
    $('level').value = $('default-level').value;
  };

  function showCalibration() {
    const times = loadTravelTimes();
    $('calibration').textContent = Object.values(LEVELS)
      .map(level => `${level.label}: ${times[level.duration]} ms`).join('\n');
  }

  $('calibrate').onclick = async () => {
    onDeviceUse();
    $('calibrate').disabled = true;
    try {
      const result = await calibration.run(Object.values(LEVELS).map(l => l.duration),
        (duration, i, total) => { $('calibration').textContent = `Midiendo ${duration.toString(16)} (${i}/${total})…`; });
      if (result) saveTravelTimes({ ...loadTravelTimes(), ...result });
      showCalibration();
      if (result && Object.values(LEVELS).some(l => !(l.duration in result))) {
        $('calibration').textContent += '\nAlgunas luces no respondieron';
      }
    } catch (error) {
      log('Error: ' + error.message);
    }
    $('calibrate').disabled = false;
  };

  createLab(machine, { onStart: onDeviceUse, log });
  showCalibration();

  return { cancel: () => calibration.cancel() };
}
