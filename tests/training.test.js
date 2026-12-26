import test from 'node:test';
import assert from 'node:assert/strict';
import { Session } from '../src/js/core/session.js';
import { createPlan, phaseAt } from '../src/js/modes/rounds.js';

test('arma rounds sin descanso al final', () => {
  const plan = createPlan({ rounds: 2, work: 60, rest: 30 });
  assert.deepEqual(plan.map(p => p.type), ['prep', 'work', 'rest', 'work']);
});

test('indica la fase según el tiempo', () => {
  const plan = createPlan({ rounds: 2, work: 60, rest: 30 });
  assert.equal(phaseAt(plan, 0).type, 'prep');
  assert.equal(phaseAt(plan, 5000).type, 'work');
  assert.equal(phaseAt(plan, 65000).type, 'rest');
  assert.equal(phaseAt(plan, 155000).done, true);
});

test('el ritmo no cuenta los descansos', () => {
  const session = new Session();
  session.resume(0);
  for (let i = 0; i < 30; i++) session.add({ zone: 1 });
  session.pause(30000);
  assert.equal(session.perMinute(90000), 60);
});
