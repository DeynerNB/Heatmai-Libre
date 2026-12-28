// Sesión de ejercicio: tiempo, canciones y calorías aproximadas
export const START_AFTER = 10000; // jugando más de esto empieza la sesión
export const IDLE_END = 120000; // sin actividad (o en pausa) esto, se cierra
const MET = 5.5; // golpear un saco, según el Compendium of Physical Activities
const MAX_STEP = 5000; // si la app estuvo dormida, ese hueco no cuenta como ejercicio

export function createSession({ now = () => Date.now(), weight = () => 70 } = {}) {
  let session = null;
  let pending = { song: null, ms: 0 }; // antes de que haya sesión
  let previous = null;
  let wasActive = false;

  const create = (t, ms, mode) => ({
    mode, start: t - ms, activeMs: ms, lastActive: t, pausedAt: null, pausedMs: 0,
    songs: new Set(), songMs: new Map(),
  });

  function view(until) {
    return {
      mode: session.mode,
      elapsed: Math.max(0, until - session.start - session.pausedMs),
      songs: session.songs.size,
      calories: Math.round(MET * weight() * session.activeMs / 3600000),
      paused: session.pausedAt !== null,
    };
  }

  function end(until) {
    const summary = view(until);
    session = null;
    pending = { song: null, ms: 0 };
    return summary;
  }

  function resume() {
    if (!session || session.pausedAt === null) return;
    session.pausedMs += now() - session.pausedAt;
    session.pausedAt = null;
    session.lastActive = now();
  }

  return {
    // Empieza sin esperar (Reflejos necesita poder detenerse desde el principio)
    begin(mode) {
      if (!session) session = create(now(), 0, mode);
      session.mode = mode;
      resume();
    },
    pause() {
      if (session && session.pausedAt === null) session.pausedAt = now();
    },
    resume,
    stop: () => (session ? end(session.pausedAt ?? now()) : null),
    // Se llama seguido; devuelve el resumen cuando la sesión se cierra sola
    update({ active, mode, song = null }) {
      const t = now();
      const step = previous === null ? 0 : Math.min(t - previous, MAX_STEP);
      previous = t;
      const started = active && !wasActive;
      wasActive = active;
      if (song !== null && song !== pending.song) pending = { song, ms: 0 };

      if (!session) {
        if (!active) return null;
        pending.ms += step;
        if (pending.ms <= START_AFTER) return null;
        session = create(t, pending.ms, mode);
        if (song !== null) {
          session.songs.add(song);
          session.songMs.set(song, pending.ms);
        }
        return null;
      }
      if (started) resume();
      if (active && session.pausedAt === null) {
        session.mode = mode;
        session.activeMs += step;
        session.lastActive = t;
        if (song !== null) {
          const ms = (session.songMs.get(song) ?? 0) + step;
          session.songMs.set(song, ms);
          if (ms > START_AFTER) session.songs.add(song);
        }
        return null;
      }
      const since = session.pausedAt ?? session.lastActive;
      return t - since >= IDLE_END ? end(session.lastActive) : null;
    },
    current: () => (session ? view(session.pausedAt ?? now()) : null),
  };
}
