// Lista de mapas guardados
import { deleteMap, isEdited, listMaps, loadMap } from '../core/beat-map.js';
import { getSong } from '../core/library.js';
import { thumbnail } from '../ui/cards.js';
import { ask } from '../ui/dialog.js';
import { $ } from '../ui/dom.js';

export function createMaps({ onEdit }) {
  function render() {
    const rows = listMaps().map(id => {
      const map = loadMap(id);
      const title = getSong(id).title || 'Canción';
      const row = document.createElement('div');
      const open = document.createElement('button');
      const image = document.createElement('img');
      const text = document.createElement('span');
      const detail = document.createElement('small');
      const remove = document.createElement('button');
      row.className = 'map-row';
      open.className = 'map-open';
      image.src = thumbnail(id);
      image.alt = '';
      text.textContent = title;
      detail.textContent = isEdited(map) ? `${map.notes.length} beats · editado` : `${map.length} beats`;
      text.append(detail);
      open.append(image, text);
      open.onclick = () => onEdit(id);
      remove.textContent = 'Eliminar';
      remove.onclick = async () => {
        if (!await ask(`¿Eliminar el mapa de "${title}"?`, 'Eliminar')) return;
        deleteMap(id);
        render();
      };
      row.append(open, remove);
      return row;
    });
    $('map-list').replaceChildren(...rows);
    $('map-empty').hidden = rows.length > 0;
  }

  return { render };
}
