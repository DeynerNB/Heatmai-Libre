// Transporte para la app Android (plugin BLE de Capacitor)
import { BleClient, numberToUUID } from '@capacitor-community/bluetooth-le';
import { DEVICE } from '../config.js';
import { Transport } from './transport.js';

const service = numberToUUID(DEVICE.service);
const notify = numberToUUID(DEVICE.notify);
const writer = numberToUUID(DEVICE.write);

export class NativeTransport extends Transport {
  #id;

  async connect() {
    await BleClient.initialize({ androidNeverForLocation: true });
    // Primero buscarla sola; si no sale, mostrar todo lo que haya cerca
    const device = await this.#find() ?? await BleClient.requestDevice({ optionalServices: [service] });
    this.#id = device.deviceId;
    await this.open();
  }

  // Ignora mayúsculas y acepta también el servicio anunciado
  async #find(timeout = 8000) {
    let found = null;
    let done;
    const wait = new Promise(resolve => { done = resolve; });
    await BleClient.requestLEScan({}, ({ device, localName, uuids }) => {
      const name = (localName ?? device.name ?? '').toUpperCase();
      if (!name.startsWith('HEATMAI') && !uuids?.includes(service)) return;
      found = device;
      done();
    });
    const timer = setTimeout(done, timeout);
    await wait;
    clearTimeout(timer);
    await BleClient.stopLEScan();
    return found;
  }

  async open() {
    await BleClient.connect(this.#id, () => this.emit('disconnect'));
    await BleClient.startNotifications(this.#id, service, notify, view =>
      this.emit('data', new Uint8Array(view.buffer, view.byteOffset, view.byteLength)));
  }

  disconnect() {
    if (this.#id) BleClient.disconnect(this.#id).catch(() => {});
  }

  send(bytes) {
    return BleClient.write(this.#id, service, writer, new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength));
  }
}
