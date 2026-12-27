// Reproductor de YouTube dentro de la app (IFrame Player API)
import { videoId } from '../core/video-id.js';
import { $ } from './dom.js';

const KEY = 'heatmai.video';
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
  let player = null;

  async function show(id) {
    const YT = await loadApi();
    if (player) return player.cueVideoById(id);

    const frame = document.createElement('iframe');
    // Sin referente, YouTube rechaza el reproductor (error 153)
    frame.referrerPolicy = 'strict-origin-when-cross-origin';
    frame.allow = 'autoplay; encrypted-media; picture-in-picture';
    frame.src = `https://www.youtube.com/embed/${id}?enablejsapi=1&playsinline=1&rel=0&origin=${encodeURIComponent(location.origin)}`;
    $('player').replaceChildren(frame);
    $('player').hidden = false;
    player = new YT.Player(frame, {
      events: {
        onStateChange: event => { if (event.data === YT.PlayerState.ENDED) onEnded(); },
        onError: event => log('YouTube: error ' + event.data),
      },
    });
  }

  function load() {
    const id = videoId($('video-url').value);
    if (!id) return alert('Pega un enlace de YouTube');
    try { localStorage.setItem(KEY, $('video-url').value); } catch { /* sin almacenamiento */ }
    show(id).catch(error => alert(error.message));
  }

  $('video-load').onclick = load;
  try { $('video-url').value = localStorage.getItem(KEY) ?? ''; } catch { /* sin almacenamiento */ }

  return {
    play() { player?.playVideo?.(); },
  };
}
