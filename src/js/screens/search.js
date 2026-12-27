// Un solo campo: si es un enlace lo carga, si no busca en YouTube
import { getSetting } from '../core/settings.js';
import { videoId } from '../core/video-id.js';
import { searchVideos } from '../core/youtube-search.js';
import { songCard } from '../ui/cards.js';
import { $ } from '../ui/dom.js';

// La API devuelve los títulos con entidades HTML
const decode = text => new DOMParser().parseFromString(text, 'text/html').documentElement.textContent;

export function createSearch({ onPick }) {
  const results = $('results');
  const status = text => { $('search-status').textContent = text; };

  $('search').onsubmit = async event => {
    event.preventDefault();
    const text = $('query').value.trim();
    if (!text) return;
    $('query').blur();
    const id = videoId(text);
    if (id) return onPick({ id });

    const key = getSetting('apiKey');
    if (!key) return status('Para buscar, pega tu clave en Ajustes → Clave de YouTube');
    status('Buscando…');
    try {
      const videos = await searchVideos(text, key);
      results.replaceChildren(...videos.map(video => songCard({ ...video, title: decode(video.title) }, onPick)));
      status(videos.length ? '' : 'Sin resultados');
    } catch (error) {
      status(error.message);
    }
  };
}
