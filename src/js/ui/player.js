// Reproductor de YouTube dentro de la app (IFrame Player API)
import { $ } from './dom.js';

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

export function createPlayer({ onEnded, log }) {
  let ready = null; // promesa del reproductor ya listo
  let player = null;

  async function create(id) {
    const YT = await loadApi();
    const frame = document.createElement('iframe');
    // Sin referente, YouTube rechaza el reproductor (error 153)
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.allow = 'autoplay; encrypted-media; picture-in-picture';
    frame.src = `https://www.youtube.com/embed/${id}?enablejsapi=1&playsinline=1&rel=0&origin=${encodeURIComponent(location.origin)}`;
    $('player').replaceChildren(frame);
    $('player').hidden = false;
    return new Promise(resolve => {
      const created = new YT.Player(frame, {
        events: {
          onReady: () => { player = created; resolve(created); },
          onStateChange: event => { if (event.data === YT.PlayerState.ENDED) onEnded(); },
          onError: event => log('YouTube: error ' + event.data),
        },
      });
    });
  }

  return {
    async load(id) {
      try {
        if (ready) return (await ready).cueVideoById(id);
        ready = create(id);
        await ready;
      } catch (error) {
        ready = null;
        alert(error.message);
      }
    },
    play() { player?.playVideo(); },
  };
}
