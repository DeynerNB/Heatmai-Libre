import { favorites, recents } from '../core/library.js';
import { getSetting } from '../core/settings.js';
import { songCard } from '../ui/cards.js';
import { $ } from '../ui/dom.js';

export function renderHome(onPick) {
  const name = getSetting('name').trim();
  $('greeting').textContent = name ? `Bienvenido ${name}` : 'Bienvenido';
  const fill = (element, songs, empty) => {
    element.replaceChildren(...songs.map(song => songCard(song, onPick)));
    if (songs.length) return;
    const text = document.createElement('p');
    text.className = 'empty';
    text.textContent = empty;
    element.append(text);
  };
  fill($('recents'), recents(), 'Busca una canción para empezar');
  fill($('favorites'), favorites(), 'Toca el corazón de una canción para guardarla');
}
