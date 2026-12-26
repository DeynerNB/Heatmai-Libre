// Bytes y tramas de la máquina. No toca Bluetooth ni la pantalla.
const fromHex = hex => Uint8Array.from(hex.match(/../g), x => parseInt(x, 16));

export const toHex = bytes =>
  [...bytes].map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();

export const COMMANDS = {
  hello: fromHex('FCAA0001000CB3'),
  mode2: fromHex('FC5500030001000257'),
  openChannel: fromHex('FC55000B0000000100'),
  powerOn: fromHex('FC5500010001000154'),
  freeMode: fromHex('FC5500030001000357'),
  powerOff: fromHex('FC5500010001000053'), // pendiente: no apaga
};

export const START_SEQUENCE = ['hello', 'mode2', 'openChannel', 'powerOn', 'freeMode'];

// Pendiente: no enciende la luz en golpe libre
export const lightZone = zone =>
  Uint8Array.of(0xfc, 0x55, 0x00, 0x02, 0x00, 0x01, 0x48, zone, 0x54 + zone);

// Golpe: FC AA 00 31 zona suma. Las tramas pueden llegar pegadas o partidas.
export function createHitParser() {
  const buffer = [];
  return function parse(bytes) {
    buffer.push(...bytes);
    const zones = [];
    while (buffer.length >= 6) {
      const [a, b, c, d, zone, sum] = buffer;
      const isHit = a === 0xfc && b === 0xaa && c === 0x00 && d === 0x31 &&
        ((a + b + c + d + zone) & 0xff) === sum;
      if (isHit) {
        buffer.splice(0, 6);
        zones.push(zone);
      } else {
        buffer.shift();
      }
    }
    return zones;
  };
}
