// Conteo de la sesión actual. El ritmo se calcula sobre el tiempo activo.
export class Session {
  total = 0;
  byZone = {};
  #activeMs = 0;
  #since = null;

  resume(now) { this.#since ??= now; }

  pause(now) {
    if (this.#since !== null) this.#activeMs += now - this.#since;
    this.#since = null;
  }

  add({ zone }) {
    this.total++;
    this.byZone[zone] = (this.byZone[zone] ?? 0) + 1;
  }

  activeMs(now) {
    return this.#activeMs + (this.#since === null ? 0 : now - this.#since);
  }

  perMinute(now) {
    const minutes = this.activeMs(now) / 60000;
    return minutes > 0.05 ? Math.round(this.total / minutes) : 0;
  }

  reset() {
    this.total = 0;
    this.byZone = {};
    this.#activeMs = 0;
    this.#since = null;
  }
}
