// Un solo campo: si es un enlace lo carga, si no busca en YouTube.
// Al llegar al final de los resultados se pide la página siguiente.
import { getSetting } from '../core/settings.js';
import { videoId } from '../core/video-id.js';
import { searchVideos } from '../core/youtube-search.js';
import { songCard } from '../ui/cards.js';
import { $ } from '../ui/dom.js';

// La API devuelve los títulos con entidades HTML
const decode = text => new DOMParser().parseFromString(text, 'text/html').documentElement.textContent;

export function createSearch({ onPick }) {
  const results = $('results');
  const shown = new Set();
  let query = '';
  let next = null; // página siguiente, si la hay
  let search = 0; // para descartar respuestas de una búsqueda anterior
  let loading = false;

  const status = (id, text) => { $(id).textContent = text; };

  async function loadPage() {
    const mine = search;
    loading = true;
    $('spinner').hidden = false;
    status('more-status', '');
    try {
      const page = await searchVideos(query, getSetting('apiKey'), { pageToken: next });
      if (mine !== search) return;
      // YouTube a veces repite videos entre páginas
      const videos = page.videos.filter(video => !shown.has(video.id));
      videos.forEach(video => shown.add(video.id));
      results.append(...videos.map(video => songCard({ ...video, title: decode(video.title) }, onPick)));
      next = page.next;
      status('search-status', shown.size ? '' : 'Sin resultados');
    } catch (error) {
      if (mine === search) status(shown.size ? 'more-status' : 'search-status', error.message);
    } finally {
      if (mine === search) {
        loading = false;
        $('spinner').hidden = true;
      }
    }
  }

  // Avisa cuando el final de la lista entra en pantalla
  new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && next && !loading) loadPage();
  }).observe($('results-end'));

  $('search').onsubmit = event => {
    event.preventDefault();
    const text = $('query').value.trim();
    if (!text) return;
    $('query').blur();
    const id = videoId(text);
    if (id) return onPick({ id });
    if (!getSetting('apiKey')) {
      return status('search-status', 'Para buscar, pega tu clave en Ajustes → Clave de YouTube');
    }
    search++;
    query = text;
    next = null;
    shown.clear();
    results.replaceChildren();
    status('search-status', '');
    loadPage();
  };
}
