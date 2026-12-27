// Un solo campo: si es un enlace lo carga, si no busca en YouTube
import { videoId } from '../core/video-id.js';
import { searchVideos } from '../core/youtube-search.js';
import { $ } from './dom.js';

const KEY = 'heatmai.apiKey';

export function createSearch({ onPick }) {
  const results = $('results');

  function pick(id) {
    results.replaceChildren();
    onPick(id);
  }

  function row({ id, title, channel, thumbnail }) {
    // La API devuelve los títulos con entidades HTML
    const decode = text => new DOMParser().parseFromString(text, 'text/html').documentElement.textContent;
    const button = document.createElement('button');
    const image = document.createElement('img');
    const name = document.createElement('span');
    const author = document.createElement('small');
    image.src = thumbnail;
    image.alt = '';
    name.textContent = decode(title);
    author.textContent = decode(channel);
    name.append(author);
    button.append(image, name);
    button.onclick = () => pick(id);
    return button;
  }

  $('search').onsubmit = async event => {
    event.preventDefault();
    const text = $('query').value.trim();
    if (!text) return;
    $('query').blur();
    const id = videoId(text);
    if (id) return pick(id);

    const key = $('api-key').value.trim();
    if (!key) {
      $('key-settings').open = true;
      return alert('Para buscar, pega tu clave de YouTube abajo');
    }
    results.textContent = 'Buscando…';
    try {
      const videos = await searchVideos(text, key);
      results.replaceChildren(...videos.map(row));
      if (!videos.length) results.textContent = 'Sin resultados';
    } catch (error) {
      results.textContent = error.message;
    }
  };

  // La clave se guarda solo en este teléfono
  try { $('api-key').value = localStorage.getItem(KEY) ?? ''; } catch { /* sin almacenamiento */ }
  $('api-key').onchange = () => {
    try { localStorage.setItem(KEY, $('api-key').value.trim()); } catch { /* sin almacenamiento */ }
  };

  return { pick };
}
