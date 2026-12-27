// Canciones recientes y favoritas
import { getSetting, setSetting } from './settings.js';

const RECENTS = 10;

function load() {
  try { return { songs: {}, recents: [], favorites: [], ...JSON.parse(getSetting('library', '{}')) }; }
  catch { return { songs: {}, recents: [], favorites: [] }; }
}

function change(update) {
  const data = load();
  update(data);
  // Solo se guardan los datos de las canciones que siguen en alguna lista
  // Las canciones con mapa también se conservan, para el editor
  const used = new Set([...data.recents, ...data.favorites,
    ...Object.keys(data.songs).filter(id => getSetting('map.' + id))]);
  data.songs = Object.fromEntries(Object.entries(data.songs).filter(([id]) => used.has(id)));
  setSetting('library', JSON.stringify(data));
}

const describeIn = (data, id, title) => {
  if (title || !data.songs[id]) data.songs[id] = { title: title ?? '' };
};

const list = key => {
  const data = load();
  return data[key].map(id => ({ id, ...data.songs[id] }));
};

export const recents = () => list('recents');
export const favorites = () => list('favorites');
export const getSong = id => ({ id, ...load().songs[id] });
export const isFavorite = id => load().favorites.includes(id);

export function openSong(id, title) {
  change(data => {
    describeIn(data, id, title);
    data.recents = [id, ...data.recents.filter(other => other !== id)].slice(0, RECENTS);
  });
}

export function describeSong(id, title) {
  change(data => describeIn(data, id, title));
}

export function toggleFavorite(id) {
  change(data => {
    data.favorites = data.favorites.includes(id)
      ? data.favorites.filter(other => other !== id)
      : [id, ...data.favorites];
  });
}
