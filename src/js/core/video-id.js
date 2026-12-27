// Saca el identificador de un enlace de YouTube (o null si no lo es)
export function videoId(text) {
  const value = text.trim();
  if (/^[\w-]{11}$/.test(value)) return value;
  const match = value.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:\S*?&)?v=|shorts\/|embed\/|live\/))([\w-]{11})(?![\w-])/);
  return match ? match[1] : null;
}
