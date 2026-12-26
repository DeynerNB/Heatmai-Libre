// Conteo de la sesión actual
export class Session {
  total = 0;
  byZone = {};
  #start = null;

  add({ zone, time }) {
    this.#start ??= time;
    this.total++;
    this.byZone[zone] = (this.byZone[zone] ?? 0) + 1;
  }

  perMinute(now) {
    if (this.#start === null) return 0;
    const minutes = (now - this.#start) / 60000;
    return minutes > 0.05 ? Math.round(this.total / minutes) : 0;
  }

  reset() {
    this.total = 0;
    this.byZone = {};
    this.#start = null;
  }
}
