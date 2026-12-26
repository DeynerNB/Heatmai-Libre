// La máquina vista por la app: conectar, mandar órdenes y recibir golpes.
import { TIMING, ZONES } from '../config.js';
import { Emitter } from '../core/emitter.js';
import { COMMANDS, START_SEQUENCE, createHitParser, lightZone, toHex } from './protocol.js';

export class Heatmai extends Emitter {
  #transport;
  #parse = createHitParser();
  #lastHit = new Map();

  constructor(transport) {
    super();
    this.#transport = transport;
    transport.on('data', bytes => this.#receive(bytes));
    transport.on('write', bytes => this.emit('log', '> ' + toHex(bytes)));
    transport.on('disconnect', () => this.emit('disconnect'));
  }

  async connect() {
    this.#parse = createHitParser();
    this.#lastHit.clear();
    try {
      await this.#transport.connect();
      for (const name of START_SEQUENCE) await this.#transport.write(COMMANDS[name]);
    } catch (error) {
      this.#transport.disconnect();
      throw error;
    }
  }

  async startFreeMode() {
    await this.#transport.write(COMMANDS.powerOn);
    await this.#transport.write(COMMANDS.freeMode);
  }

  lightZone(zone) { return this.#transport.write(lightZone(zone)); }

  powerOff() { return this.#transport.write(COMMANDS.powerOff); }

  #receive(bytes) {
    this.emit('log', '< ' + toHex(bytes));
    const time = performance.now();
    for (const zone of this.#parse(bytes)) {
      if (!(zone in ZONES)) continue;
      if (time - (this.#lastHit.get(zone) ?? -Infinity) < TIMING.hitDebounceMs) continue;
      this.#lastHit.set(zone, time);
      this.emit('hit', { zone, time });
    }
  }
}
