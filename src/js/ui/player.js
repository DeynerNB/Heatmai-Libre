// Reproductor de YouTube dentro de la app (IFrame Player API)
import { notify } from './dialog.js';

let api = null;

function loadApi() {
  api ??= new Promise((resolve, reject) => {
    window.onYouTubeIframeAPIReady = () => resolve(window.YT);
    const script = document.createElement('script');
    script.src = 'https://www.youtube.com/iframe_api';
    script.onerror = () => { api = null; script.remove(); reject(new Error('Sin conexión con YouTube')); };
    document.head.append(script);
  });
  return api;
}

// Estados del IFrame API que le importan al juego
const STATES = { 0: 'ended', 1: 'playing', 2: 'paused' };

export function createPlayer({ element, onState, onInfo, log }) {
  let ready = null; // promesa del reproductor ya listo
  let player = null;
  let current = null; // video cargado

  // El título llega cuando YouTube ya cargó el video
  function info() {
    const data = player?.getVideoData?.();
    if (data?.video_id === current) onInfo(current, data.title);
  }

  async function create(id) {
    const YT = await loadApi();
    const frame = document.createElement('iframe');
    // Sin referente, YouTube rechaza el reproductor (error 153)
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.allow = 'autoplay; encrypted-media; picture-in-picture';
    frame.src = `https://www.youtube.com/embed/${id}?enablejsapi=1&playsinline=1&rel=0&origin=${encodeURIComponent(location.origin)}`;
    element.replaceChildren(frame);
    return new Promise(resolve => {
      const created = new YT.Player(frame, {
        events: {
          onReady: () => { player = created; resolve(created); info(); },
          onStateChange: event => {
            info();
            if (event.data in STATES) onState(STATES[event.data]);
          },
          onError: event => log('YouTube: error ' + event.data),
        },
      });
    });
  }

  return {
    async load(id) {
      current = id;
      try {
        if (ready) return (await ready).cueVideoById(id);
        ready = create(id);
        const created = await ready;
        if (current !== id) created.cueVideoById(current);
      } catch (error) {
        ready = null;
        current = null;
        notify(error.message);
      }
    },
    id: () => (player ? current : null),
    // Segundos del video, o null si no está sonando
    position: () => (player?.getPlayerState() === 1 ? player.getCurrentTime() : null),
    duration: () => player?.getDuration() ?? 0,
    pause() { if (player?.getPlayerState() === 1) player.pauseVideo(); },
    resume() { player?.playVideo(); },
    // Posición actual, también en pausa
    time: () => player?.getCurrentTime?.() ?? 0,
    // En un video sin empezar, seekTo lo pondría a sonar
    seek(seconds) { if ([1, 2].includes(player?.getPlayerState())) player.seekTo(seconds, true); },
    playFrom(seconds) {
      player?.seekTo(seconds, true);
      player?.playVideo();
    },
    restart() {
      player?.seekTo(0, true);
      player?.playVideo();
    },
  };
}
