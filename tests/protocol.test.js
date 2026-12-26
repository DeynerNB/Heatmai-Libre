import test from 'node:test';
import assert from 'node:assert/strict';
import { createHitParser, lightZone, parseReport, toHex } from '../src/js/device/protocol.js';

const bytes = hex => Uint8Array.from(hex.match(/../g), x => parseInt(x, 16));

test('lee un golpe', () => {
  assert.deepEqual(createHitParser()(bytes('FCAA003106DD')), [6]);
});

test('separa tramas pegadas', () => {
  assert.deepEqual(createHitParser()(bytes('FCAA003104DBFCAA003105DC')), [4, 5]);
});

test('une tramas partidas', () => {
  const parse = createHitParser();
  assert.deepEqual(parse(bytes('FCAA003105')), []);
  assert.deepEqual(parse(bytes('DC')), [5]);
});

test('ignora el reporte y los ecos', () => {
  const parse = createHitParser();
  assert.deepEqual(parse(bytes('FCAA0001000C' + '00'.repeat(28) + 'B3')), []);
  assert.deepEqual(parse(bytes('FC5500030001000357')), []);
  assert.deepEqual(parse(bytes('FCAA003101D8')), [1]);
});

test('arma el comando de luz', () => {
  assert.equal(toHex(lightZone(2)), 'FC5500020001480256');
});

test('lee el reporte del modo luces', () => {
  const frame = bytes('FCAA0001000C' + '00'.repeat(28) + 'B3');
  assert.equal(parseReport(frame).onTime.length, 6);
  assert.equal(parseReport(bytes('FCAA0001000CB3')), null);
});
