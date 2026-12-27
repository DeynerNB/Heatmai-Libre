// La máquina vista por la app: conectar, mandar órdenes y recibir golpes.
import { TIMING, ZONES } from '../config.js';

import { Emitter } from '../core/emitter.js';
import { COMMANDS, START_SEQUENCE, createHitParser, lightZone, parseReport, toHex } from './protocol.js';

export class Heatmai extends Emitter {
  #transport;
  #parse = createHitParser();
  #lastHit = new Map();
  #ready = false;
  #closed = false; // el usuario pidió desconectar

  constructor(transport) {
    super();
    this.#transport = transport;
    transport.on('data', bytes => this.#receive(bytes));
    transport.on('write', bytes => this.emit('log', '> ' + toHex(bytes)));
    transport.on('disconnect', () => this.#recover());
  }

  async connect() {
    this.#closed = false;
    try {
      await this.#transport.connect();
      await this.#start();
    } catch (error) {
      this.#transport.disconnect();
      throw error;
    }
  }

  async #start() {
    this.#parse = createHitParser();
    this.#lastHit.clear();
    for (const name of START_SEQUENCE) await this.#send(COMMANDS[name]);
    this.#ready = true;
  }

  async disconnect() {
    this.#closed = true;
    this.#ready = false;
    await this.stop().catch(() => {});
    this.#transport.disconnect();
    this.emit('disconnect');
  }

  // Si la conexión se cae, intenta recuperarla 3 veces
  async #recover() {
    if (!this.#ready) return;
    this.#ready = false;
    for (let attempt = 1; attempt <= 3; attempt++) {
      if (this.#closed) return;
      this.emit('reconnecting', attempt);
      await new Promise(resolve => setTimeout(resolve, attempt * 1000));
      if (this.#closed) return;
      try {
        await this.#transport.open();
        await this.#start();
        this.emit('reconnected');
        return;
      } catch (error) {
        this.emit('log', 'Reconexión fallida: ' + error.message);
      }
    }
    this.emit('disconnect');
  }

  #send(bytes) { return this.#transport.write(bytes); }

  async startFreeMode() {
    await this.#send(COMMANDS.powerOn);
    await this.#send(COMMANDS.freeMode);
  }

  async startLightMode() {
    await this.#send(COMMANDS.mode2);
    await this.#send(COMMANDS.powerOn);
  }

  lightZone(point, duration) { return this.#send(lightZone(point, duration)); }

  stop() { return this.#send(COMMANDS.stop); }

  #receive(bytes) {
    this.emit('log', '< ' + toHex(bytes));
    const report = parseReport(bytes);
    if (report) this.emit('report', report);
    const time = performance.now();
    for (const zone of this.#parse(bytes)) {
      if (!(zone in ZONES)) continue;
      if (time - (this.#lastHit.get(zone) ?? -Infinity) < TIMING.hitDebounceMs) continue;
      this.#lastHit.set(zone, time);
      this.emit('hit', { zone, time });
    }
  }
}
