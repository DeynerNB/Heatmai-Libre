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
    const device = await BleClient.requestDevice({ namePrefix: DEVICE.namePrefixes[0], optionalServices: [service] });
    this.#id = device.deviceId;
    await this.open();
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
