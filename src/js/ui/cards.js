// Tarjeta de canción: miniatura y título
export const thumbnail = id => `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;

export function songCard(song, onPick) {
  const button = document.createElement('button');
  const image = document.createElement('img');
  const title = document.createElement('span');
  button.type = 'button';
  button.className = 'song';
  image.src = thumbnail(song.id);
  image.alt = '';
  image.loading = 'lazy';
  title.textContent = song.title || 'Canción';
  button.append(image, title);
  button.onclick = () => onPick(song);
  return button;
}
