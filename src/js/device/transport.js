// Base común: eventos y cola de escritura (BLE no admite dos a la vez)
import { TIMING } from '../config.js';
import { Emitter } from '../core/emitter.js';

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

export class Transport extends Emitter {
  #queue = Promise.resolve();

  write(bytes) {
    const task = this.#queue.then(async () => {
      this.emit('write', bytes);
      await this.send(bytes);
      await sleep(TIMING.writeGapMs);
    });
    this.#queue = task.catch(() => {});
    return task;
  }
}
