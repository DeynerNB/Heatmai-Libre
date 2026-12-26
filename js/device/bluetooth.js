// Transporte BLE: conectar, escribir y avisar cuando llegan datos.
import { DEVICE, TIMING } from '../config.js';
import { Emitter } from '../core/emitter.js';

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

export class BluetoothTransport extends Emitter {
  #device;
  #writer;
  #queue = Promise.resolve();

  async connect() {
    if (!navigator.bluetooth) throw new Error('Este navegador no soporta Web Bluetooth (o falta https)');
    this.#device = await navigator.bluetooth.requestDevice({
      filters: DEVICE.namePrefixes.map(namePrefix => ({ namePrefix })),
      optionalServices: [DEVICE.service],
    });
    this.#device.addEventListener('gattserverdisconnected', this.#onDisconnect);
    await this.open();
  }

  // Abre (o reabre) la conexión con la máquina ya elegida
  async open() {
    const server = await this.#device.gatt.connect();
    const service = await server.getPrimaryService(DEVICE.service);
    const notifier = await service.getCharacteristic(DEVICE.notify);
    this.#writer = await service.getCharacteristic(DEVICE.write);
    notifier.addEventListener('characteristicvaluechanged', event =>
      this.emit('data', new Uint8Array(event.target.value.buffer)));
    await notifier.startNotifications();
  }

  #onDisconnect = () => this.emit('disconnect');

  disconnect() {
    this.#device?.gatt.disconnect();
  }

  // Cola: BLE no admite dos escrituras a la vez
  write(bytes) {
    const task = this.#queue.then(async () => {
      this.emit('write', bytes);
      await this.#writer.writeValue(bytes);
      await sleep(TIMING.writeGapMs);
    });
    this.#queue = task.catch(() => {});
    return task;
  }
}
