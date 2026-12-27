// Puntuación: golpes a tiempo seguidos, y el récord de cada nivel
const KEY = 'heatmai.records';

function loadRecords() {
  try { return JSON.parse(localStorage.getItem(KEY)) ?? {}; }
  catch { return {}; }
}

export const getRecord = level => loadRecords()[level] ?? 0;

export function createScore(level) {
  const previous = getRecord(level);
  const score = { onTime: 0, early: 0, miss: 0, combo: 0, best: 0, record: previous, newRecord: false };

  score.add = result => {
    score[result]++;
    score.combo = result === 'onTime' ? score.combo + 1 : 0;
    score.best = Math.max(score.best, score.combo);
    if (score.best <= score.record) return;
    // Se guarda al momento, por si la sesión se corta
    score.record = score.best;
    score.newRecord = true;
    try { localStorage.setItem(KEY, JSON.stringify({ ...loadRecords(), [level]: score.best })); } catch { /* sin almacenamiento */ }
  };
  return score;
}
