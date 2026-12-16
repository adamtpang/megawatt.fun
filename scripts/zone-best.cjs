// The most one battery could have earned from energy trading: every ERCOT price known in advance.
// Same battery, same 12 months and same real-time load zone prices as scripts/zone-value.cjs,
// so the two numbers bracket a real operator: a timer at the bottom, perfect knowledge at the top.
// Dynamic program over stored energy, one step per hour. Equal sqrt(efficiency) losses each way,
// reserve is a hard floor, starts and ends at the reserve. The grid rounds each hour's
// power limit down, so the result is never above the true maximum.
// Usage: node scripts/zone-best.cjs  -> writes data/zone-best.json
'use strict';
const fs = require('fs'), path = require('path');

const STEPS = 320; // stored-energy levels between the reserve and full

// prices: $/MWh per hour, in order. Returns $ over the whole series.
function best(prices, spec, levels) {
  const steps = levels || STEPS;
  const eta = Math.sqrt(spec.efficiency);
  const step = spec.capacity * (1 - spec.reserve) / steps;
  const up = Math.floor(spec.power * eta / step + 1e-9); // most levels gained in one hour
  const down = Math.floor(spec.power / eta / step + 1e-9); // most levels lost in one hour
  let prev = new Float64Array(steps + 1).fill(-Infinity);
  let cur = new Float64Array(steps + 1);
  prev[0] = 0;
  for (const price of prices) {
    const buy = step / eta * price / 1000;
    const sell = step * eta * price / 1000;
    for (let to = 0; to <= steps; to++) {
      let v = prev[to];
      for (let from = Math.max(0, to - up); from < to; from++) v = Math.max(v, prev[from] - (to - from) * buy);
      const end = Math.min(steps, to + down);
      for (let from = to + 1; from <= end; from++) v = Math.max(v, prev[from] + (from - to) * sell);
      cur[to] = v;
    }
    [prev, cur] = [cur, prev];
  }
  return prev[0];
}

function build() {
  const all = require('../data/deployment/prices.json');
  const zv = require('../data/zone-value.json');
  return {
    built: new Date().toISOString().slice(0, 10),
    period: all.period,
    spec: zv.spec,
    about: 'timer: zone-value.json, the fixed daily clock. best: the most the same battery could have earned on the same real-time prices with every price known in advance. No operator can reach it. Both are energy trading only.',
    method: 'Dynamic program over stored energy in ' + STEPS + ' levels, one step per hour, hourly average real-time load zone prices. 88% round trip, 20% backup reserve, 20 kW limit, starts and ends at the reserve.',
    sources: zv.sources,
    zones: zv.zones.map((z) => ({ id: z.id, timer: z.usdPerYear, best: Math.round(best(all.zones[z.id].rows.map((r) => r[4]), zv.spec) * 100) / 100 })),
  };
}

if (require.main === module) {
  const out = build();
  fs.writeFileSync(path.join(__dirname, '../data/zone-best.json'), JSON.stringify(out, null, 1) + '\n');
  for (const z of out.zones) console.log(z.id, 'timer', z.timer, 'best', z.best);
}

module.exports = { best, STEPS };
