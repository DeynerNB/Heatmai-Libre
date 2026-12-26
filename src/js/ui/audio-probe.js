// Pantalla para comprobar si se puede capturar la app de música
import { AudioCapture } from '../native/audio-capture.js';
import { $ } from './dom.js';

export function createAudioProbe(log) {
  let beats = 0;
  let peak = 0;
  const meter = $('audio-level').parentElement;
  const running = on => {
    $('audio-start').disabled = on;
    $('audio-stop').disabled = !on;
  };

  AudioCapture.addListener('level', ({ level, beat }) => {
    peak = Math.max(peak, level);
    $('audio-level').style.width = `${Math.min(100, level * 300)}%`;
    $('audio-peak').textContent = peak.toFixed(3);
    if (!beat) return;
    $('audio-beats').textContent = ++beats;
    meter.classList.add('beat');
    setTimeout(() => meter.classList.remove('beat'), 100);
  });
  AudioCapture.addListener('stopped', () => running(false));

  $('audio-start').onclick = async () => {
    beats = 0;
    peak = 0;
    $('audio-beats').textContent = 0;
    try {
      await AudioCapture.start();
      running(true);
    } catch (error) {
      log('Audio: ' + error.message);
      alert('No se pudo capturar el audio: ' + error.message);
    }
  };
  $('audio-stop').onclick = () => AudioCapture.stop();
  $('audio-probe').hidden = false;
}
