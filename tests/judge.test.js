import test from 'node:test';
import assert from 'node:assert/strict';
import { parseReport } from '../src/js/device/protocol.js';
import { createTracker, emptyReport, judge } from '../src/js/modes/judge.js';

const read = hex => parseReport(Uint8Array.from(hex.match(/../g), x => parseInt(x, 16)));

// Tramas reales de la máquina, zona 5
const early = read('FCAA0001000C00000000000000000000000000000000000000000001000000010001B6');
const onTime = read('FCAA0001000C00000000000000000001000000000000000000000001000000020002B9');

test('reconoce golpe adelantado y luego a tiempo', () => {
  assert.equal(judge(emptyReport(), early, 5), 'early');
  assert.equal(judge(early, onTime, 5), 'onTime');
});

test('si nada cambia es un fallo', () => {
  assert.equal(judge(onTime, onTime, 5), 'miss');
});

const frame = (onTime = [], earlyZones = []) => {
  const report = emptyReport();
  onTime.forEach(z => report.onTime[z - 1]++);
  earlyZones.forEach(z => report.early[z - 1]++);
  return report;
};

test('con dos luces resuelve cada una cuando llega su golpe', () => {
  const tracker = createTracker();
  tracker.add(1, 0, 1700);
  tracker.add(4, 250, 1950);
  assert.deepEqual(tracker.report(frame([1]), 700), [{ zone: 1, result: 'onTime' }]);
  assert.deepEqual(tracker.report(frame([1], [4]), 900), [{ zone: 4, result: 'early' }]);
  assert.equal(tracker.size, 0);
});

test('una luz sin golpe vence como fallo', () => {
  const tracker = createTracker();
  tracker.add(2, 0, 1000);
  assert.deepEqual(tracker.expire(999), []);
  assert.deepEqual(tracker.expire(1000), [{ zone: 2, result: 'miss' }]);
});

test('con una sola luz, un reporte sin cambios es fallo', () => {
  const tracker = createTracker();
  tracker.add(3, 0, 2000);
  assert.deepEqual(tracker.report(frame(), 1200, { missOnReport: true }), [{ zone: 3, result: 'miss' }]);
});
