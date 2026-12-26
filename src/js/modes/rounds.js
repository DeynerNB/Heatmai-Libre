// Reloj de rounds. Lógica pura: recibe el tiempo transcurrido y dice en qué fase va.
export function createPlan({ rounds, work, rest, prep = 5 }) {
  const phases = [{ type: 'prep', round: 1, seconds: prep }];
  for (let round = 1; round <= rounds; round++) {
    phases.push({ type: 'work', round, seconds: work });
    if (round < rounds && rest > 0) phases.push({ type: 'rest', round, seconds: rest });
  }
  return phases;
}

export function phaseAt(plan, elapsedMs) {
  let end = 0;
  for (let index = 0; index < plan.length; index++) {
    end += plan[index].seconds * 1000;
    if (elapsedMs < end) {
      return { ...plan[index], index, remaining: Math.ceil((end - elapsedMs) / 1000), done: false };
    }
  }
  return { type: 'done', index: plan.length, remaining: 0, done: true };
}

export function createRounds({ onPhase, onTick, onEnd }) {
  let timer = null;
  let current = null;

  function stop() {
    clearInterval(timer);
    timer = null;
    current = null;
  }

  return {
    get running() { return timer !== null; },
    get working() { return current?.type === 'work'; },
    start(options) {
      stop();
      const plan = createPlan(options);
      const start = performance.now();
      const tick = () => {
        const state = phaseAt(plan, performance.now() - start);
        if (state.done) { stop(); onEnd(); return; }
        const changed = state.index !== current?.index;
        current = state;
        if (changed) onPhase(state);
        onTick(state);
      };
      timer = setInterval(tick, 200);
      tick();
    },
    stop,
  };
}
