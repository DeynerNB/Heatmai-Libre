// Captura de la música que suena en el teléfono (solo en la app Android)
import { AudioCapture } from '../native/audio-capture.js';
import { createTempo } from '../core/tempo.js';
import { $ } from './dom.js';

const SOUND = 0.005; // por debajo se considera silencio

export function createMusicSource({ log, onStopped }) {
  const tempo = createTempo();
  const meter = $('audio-level').parentElement;
  let listening = false;

  const setListening = on => {
    listening = on;
    $('audio-start').disabled = on;
    $('audio-stop').disabled = !on;
  };

  AudioCapture.addListener('level', ({ level, beat }) => {
    $('audio-level').style.width = `${Math.min(100, level * 300)}%`;
    const now = performance.now();
    if (level > SOUND) tempo.hear(now);
    if (!tempo.period(now)) $('audio-bpm').textContent = '–';
    if (!beat) return;
    tempo.add(now);
    const period = tempo.period(now);
    $('audio-bpm').textContent = period ? Math.round(60000 / period) : '–';
    meter.classList.add('beat');
    setTimeout(() => meter.classList.remove('beat'), 100);
  });
  AudioCapture.addListener('stopped', () => {
    setListening(false);
    tempo.reset();
    onStopped();
  });

  async function start() {
    if (listening) return true;
    try {
      await AudioCapture.start();
      setListening(true);
    } catch (error) {
      log('Audio: ' + error.message);
      alert('No se pudo capturar el audio: ' + error.message);
    }
    return listening;
  }

  $('audio-start').onclick = start;
  $('audio-stop').onclick = () => AudioCapture.stop();
  $('audio-probe').hidden = false;
  return { tempo, start };
}
