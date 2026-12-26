// Compara dos reportes para saber qué pasó con la luz encendida
export const emptyReport = () => ({ onTime: [0, 0, 0, 0, 0, 0], early: [0, 0, 0, 0, 0, 0] });

export function judge(previous, report, zone) {
  const i = zone - 1;
  if (report.onTime[i] > previous.onTime[i]) return 'onTime';
  if (report.early[i] > previous.early[i]) return 'early';
  return 'miss';
}

// Lleva las luces que aún esperan veredicto
export function createTracker() {
  let previous = emptyReport();
  let pending = []; // { zone, sent, deadline }

  return {
    get size() { return pending.length; },
    has: zone => pending.some(p => p.zone === zone),
    add(zone, sent, deadline) { pending.push({ zone, sent, deadline }); },

    // missOnReport: con una sola luz, un reporte sin cambios ya es un fallo
    report(report, now, { missOnReport = false } = {}) {
      const resolved = [];
      pending = pending.filter(p => {
        const result = judge(previous, report, p.zone);
        const fail = missOnReport && now - p.sent > (p.deadline - p.sent) / 4;
        if (result === 'miss' && !fail) return true;
        resolved.push({ zone: p.zone, result });
        return false;
      });
      previous = report;
      return resolved;
    },

    expire(now) {
      const expired = pending.filter(p => now >= p.deadline);
      pending = pending.filter(p => now < p.deadline);
      return expired.map(p => ({ zone: p.zone, result: 'miss' }));
    },
  };
}
