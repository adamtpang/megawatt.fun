'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { best } = require('../scripts/zone-best.cjs');
const prices = require('../data/deployment/prices.json');
const zv = require('../data/zone-value.json');
const zb = require('../data/zone-best.json');

const ideal = { capacity: 10, power: 10, efficiency: 1, reserve: 0 };

test('known cases: buy low then sell high, nothing to earn on a flat day, losses and power limits bite', () => {
  assert.ok(Math.abs(best([0, 100], ideal, 100) - 1) < 1e-9); // 10 kWh at $100/MWh
  assert.ok(Math.abs(best([50, 50, 50], ideal, 100)) < 1e-9);
  assert.ok(Math.abs(best([100, 0], ideal, 100)) < 1e-9); // nothing stored to sell before the cheap hour
  assert.ok(Math.abs(best([0, 100], { ...ideal, power: 5 }, 100) - 0.5) < 1e-9);
  assert.ok(Math.abs(best([0, 100], { ...ideal, reserve: 0.2 }, 100) - 0.8) < 1e-9);
  const lossy = best([0, 100], { ...ideal, power: 20, efficiency: 0.81 }, 100);
  assert.ok(Math.abs(lossy - 0.9) < 1e-9); // 10 kWh stored, 90% comes out
});

test('saved values are the same battery and months as zone-value.json, and best beats the timer everywhere', () => {
  assert.deepEqual(zb.spec, zv.spec);
  assert.deepEqual(zb.period, zv.period);
  assert.deepEqual(zb.zones.map((z) => z.id), zv.zones.map((z) => z.id));
  zb.zones.forEach((z, i) => {
    assert.equal(z.timer, zv.zones[i].usdPerYear);
    assert.ok(z.best > z.timer, z.id);
  });
});

test('the saved LZ_NORTH value reproduces from the raw ERCOT prices', () => {
  const row = zb.zones.find((z) => z.id === 'LZ_NORTH');
  const again = best(prices.zones.LZ_NORTH.rows.map((r) => r[4]), zb.spec);
  assert.ok(Math.abs(again - row.best) < 0.01);
});
