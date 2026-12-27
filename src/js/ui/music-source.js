// Captura de la música que suena en el teléfono (solo en la app Android)
import { notify } from './dialog.js';
import { AudioCapture } from '../native/audio-capture.js';
import { createTempo } from '../core/tempo.js';

const SOUND = 0.005; // por debajo se considera silencio

export function createMusicSource({ log, onBeat, onStopped }) {
  const tempo = createTempo();
  let listening = false;

  AudioCapture.addListener('level', ({ level, beat }) => {
    const now = performance.now();
    if (level > SOUND) tempo.hear(now);
    if (beat) { tempo.add(now); onBeat(now); }
  });
  AudioCapture.addListener('stopped', () => {
    listening = false;
    tempo.reset();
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
        notify('No se pudo capturar el audio: ' + error.message);
      }
      return listening;
    },
    stop() {
      if (listening) AudioCapture.stop();
    },
  };
}
