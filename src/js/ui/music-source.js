// Captura de la música que suena en el teléfono (solo en la app Android)
import { AudioCapture } from '../native/audio-capture.js';
import { createTempo } from '../core/tempo.js';
import { $ } from './dom.js';

const SOUND = 0.005; // por debajo se considera silencio

export function createMusicSource({ log, onBeat, onStopped }) {
  const tempo = createTempo();
  const meter = $('audio-level').parentElement;
  let listening = false;

  const reset = () => {
    listening = false;
    tempo.reset();
    $('audio-level').style.width = '0';
    $('audio-bpm').textContent = '–';
  };

  AudioCapture.addListener('level', ({ level, beat }) => {
    $('audio-level').style.width = `${Math.min(100, level * 300)}%`;
    const now = performance.now();
    if (level > SOUND) tempo.hear(now);
    if (beat) { tempo.add(now); onBeat(now); }
    const period = tempo.period(now);
    $('audio-bpm').textContent = period ? Math.round(60000 / period) : '–';
    if (!beat) return;
    meter.classList.add('beat');
    setTimeout(() => meter.classList.remove('beat'), 100);
  });
  AudioCapture.addListener('stopped', () => {
    reset();
    onStopped();
  });

  return {
    tempo,
    async start() {
      if (listening) return true;
      try {
        await AudioCapture.start();
        listening = true;
      } catch (error) {
        log('Audio: ' + error.message);
        alert('No se pudo capturar el audio: ' + error.message);
      }
      return listening;
    },
    stop() {
      if (listening) AudioCapture.stop();
    },
  };
}
