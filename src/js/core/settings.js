// Preferencias guardadas en el teléfono
export function getSetting(name, fallback = '') {
  try { return localStorage.getItem('heatmai.' + name) ?? fallback; }
  catch { return fallback; }
}

export function setSetting(name, value) {
  try { localStorage.setItem('heatmai.' + name, value); }
  catch { /* sin almacenamiento */ }
}
