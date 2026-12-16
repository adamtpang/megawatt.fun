// Facts the tool pages state about themselves must match the files behind them.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const P = require('../pitch-core.js');

test('supply chain: the number of parts in the words is the number of parts in the data', () => {
  const n = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'][JSON.parse(read('data/supply.json')).parts.length];
  assert.match(read('supplychain.html'), new RegExp(n + ' parts to watch', 'i'));
  assert.match(read('web/app/five/page.tsx'), new RegExp('the ' + n + ' parts'));
  assert.match(read('index.html'), new RegExp(n + ' parts are watched', 'i'));
});

test('markets: every state opens a real first call on the utilities page', () => {
  const map = JSON.parse(read('data/expansion-map.json'));
  for (const s of map.states) {
    if (!map.utilities.some((u) => u.state === s.abbr)) continue; // no button is shown
    const top = P.rankState(map.utilities, s.abbr, 1)[0];
    assert.ok(top && map.utilities.some((u) => u.id === top.id && u.state === s.abbr), s.abbr);
  }
});

test('link previews: each tool page shows its own card, and the picture exists', () => {
  for (const name of ['markets', 'utilities', 'supplychain', 'financing']) {
    const h = read(name + '.html');
    assert.equal((h.match(new RegExp('https://megawatt\\.fun/og-' + name + '\\.png', 'g')) || []).length, 2, name);
    assert.ok(fs.existsSync(path.join(ROOT, `og-${name}.png`)), name);
    assert.doesNotMatch(h, /og\.png/, name);
  }
});
