// Transporte para el navegador (Web Bluetooth)
import { DEVICE } from '../config.js';
import { Transport } from './transport.js';

export class BluetoothTransport extends Transport {
  #device;
  #writer;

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

  send(bytes) {
    return this.#writer.writeValue(bytes);
  }
}
