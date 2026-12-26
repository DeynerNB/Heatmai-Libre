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
  stop: fromHex('FC5500010001000053'), // detiene el juego; no apaga la máquina
};

export const START_SEQUENCE = ['hello', 'mode2', 'openChannel', 'powerOn', 'freeMode'];

// Se probó que enciende fuera del golpe libre. La duración es el 7.º byte.
export const lightZone = (zone, duration = 0x48) =>
  Uint8Array.of(0xfc, 0x55, 0x00, 0x02, 0x00, 0x01, duration, zone, 0x54 + zone);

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

// Reporte del modo 2: cabecera (6), 14 números de 2 bytes y suma.
// Se asume el orden de la app original: 6 a tiempo, 6 adelantados, combo y máximo.
export function parseReport(bytes) {
  const header = [0xfc, 0xaa, 0x00, 0x01, 0x00, 0x0c];
  for (let start = 0; start + 35 <= bytes.length; start++) {
    if (!header.every((value, i) => bytes[start + i] === value)) continue;
    const frame = bytes.slice(start, start + 35);
    if ((frame.slice(0, 34).reduce((a, b) => a + b, 0) & 0xff) !== frame[34]) continue;
    const word = i => (frame[6 + i * 2] << 8) | frame[7 + i * 2];
    const words = Array.from({ length: 14 }, (_, i) => word(i));
    return { onTime: words.slice(0, 6), early: words.slice(6, 12), combo: words[12], maxCombo: words[13] };
  }
  return null;
}
