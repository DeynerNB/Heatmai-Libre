// Resumen de la partida; resuelve 'repeat' si se quiere jugar otra vez
import { openDialog, text } from './dialog.js';

export function showSummary({ title, score, newMap }) {
  const record = score.newRecord;
  const stats = text('p', `A tiempo ${score.onTime} · Antes ${score.early} · Fallados ${score.miss}`, 'muted');
  return openDialog({
    content: [
      text('h2', record ? '¡Nuevo récord!' : 'Fin de la partida', record ? 'record' : ''),
      text('p', title, 'muted'),
      text('b', String(score.best), record ? 'big record' : 'big'),
      text('p', `Máximo de la canción: ${score.record}`),
      stats,
      ...(newMap ? [text('p', 'Mapa de la canción guardado', 'muted')] : []),
    ],
    actions: [{ label: 'Cerrar' }, { label: 'Repetir', value: 'repeat', primary: true }],
  });
}
