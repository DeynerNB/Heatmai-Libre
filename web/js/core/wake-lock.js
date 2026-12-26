// Evita que la pantalla se apague mientras se entrena
let lock = null;
let wanted = false;

async function request() {
  try { lock = await navigator.wakeLock?.request('screen'); } catch { lock = null; }
}

export function keepAwake(on) {
  wanted = on;
  if (on) request();
  else { lock?.release(); lock = null; }
}

globalThis.document?.addEventListener?.('visibilitychange', () => {
  if (wanted && document.visibilityState === 'visible') request();
});
