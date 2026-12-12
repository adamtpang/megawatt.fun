// Homepage: one average day of a home battery, and who makes what. Math in day-core.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const C = require('../day-core.js');
const P = require('../pjm-core.js');
const F = require('../finance-core.js');
const V = require('../data/pjm-value.json');
const D = require('../data/finance-defaults.json');
const T = require('../data/day-ercot.json');
const ZV = require('../data/zone-value.json');

const root = (f) => path.join(__dirname, '..', f);
const zone = (id) => V.zones.find((z) => z.id === id);
const dayOf = (id) => C.day(zone(id), V.schedule, V.spec, { homeKw: P.DEFAULTS.tagKw });
const tz = (id) => T.zones.find((z) => z.id === id);
const texasDay = (id) => C.day(tz(id), T.schedule, T.spec, { exportKw: T.spec.power });

test('day: 24 hours, the battery ends the day where it started, and never leaves 0 to 100%', () => {
  for (const z of V.zones) {
    const d = C.day(z, V.schedule, V.spec, { homeKw: P.DEFAULTS.tagKw });
    assert.equal(d.hours.length, 24, z.id);
    assert.ok(d.hours.every((h) => h.soc >= 0 && h.soc <= 1), z.id);
    assert.ok(Math.abs(d.hours[23].soc - d.low) < 1e-9, z.id + ' ends at its low point');
    assert.ok(Math.abs(Math.max(...d.hours.map((h) => h.soc)) - 1) < 1e-9, z.id + ' fills up');
  }
});

test('day: charges in the cheap window, runs the home in the evening window, by the published clock', () => {
  const d = dayOf('COMED');
  assert.deepEqual(d.hours.filter((h) => h.state === 'charge').map((h) => h.i), [1, 2, 3, 4]);
  assert.deepEqual(d.hours.filter((h) => h.state === 'run').map((h) => h.i), [17, 18, 19, 20]);
  assert.equal(d.out, P.DEFAULTS.tagKw * 4);
  assert.ok(d.evening > d.night, 'evening power costs more than night power');
});

test('day: cash is negative while buying and ends positive; it matches the hand sum', () => {
  const d = dayOf('COMED'), h = zone('COMED').hourlyAvgRt;
  assert.ok(d.hours[4].cash < 0);
  const buy = (d.out / V.spec.efficiency / 4) * (h[1] + h[2] + h[3] + h[4]) / 1000;
  const sell = d.kw * (h[17] + h[18] + h[19] + h[20]) / 1000;
  assert.ok(Math.abs(d.hours[23].cash - (sell - buy)) < 1e-9);
  assert.ok(d.hours[23].cash > 0);
});

test('day: the average day lands near the yearly energy figure the PJM tool reports', () => {
  // The yearly figure uses every real hour, so an average day times 365 is close, not equal.
  const perYear = dayOf('COMED').hours[23].cash * 365, model = P.valueZone(zone('COMED'), {}).energy;
  assert.ok(Math.abs(perYear - model) / model < 0.25, perYear + ' vs ' + model);
});

test('day: ComEd peaks begin at 4 PM Central, outside the evening window', () => {
  const d = dayOf('COMED');
  assert.equal(d.peakHour, 16);
  assert.equal(d.peakMissed, true);
  assert.equal(d.allPeaksSameHour, true);
  assert.equal(d.hours[16].peak, true);
});

test('texas: eight ERCOT zones built from the repo\'s own price files, with the yearly value from zone-value.json', () => {
  assert.equal(T.zones.length, 8);
  for (const z of T.zones) {
    assert.equal(z.hourlyAvgRt.length, 24, z.id);
    assert.ok(z.hours >= 8759 && z.hours <= 8761, z.id + ' covers a year');
    assert.equal(z.energyUsdPerYear, ZV.zones.find((x) => x.id === z.id).usdPerYear, z.id);
    assert.ok(Math.abs(z.hourlyAvgRt.reduce((s, x) => s + x, 0) / 24 - z.avgRtUsdPerMwh) < 0.5, z.id + ' hourly average agrees with the yearly average');
  }
  for (const id of ['LZ_AEN', 'LZ_CPS', 'LZ_LCRA']) assert.equal(tz(id).choice, 'none', id + ' is a city utility or co-op zone');
  assert.equal(tz('LZ_NORTH').choice, 'open');
});

test('texas day: charges at midday until full, sells in the evening down to the backup reserve', () => {
  const d = texasDay('LZ_AEN'), usable = T.spec.capacity * (1 - T.spec.reserve);
  assert.ok(Math.abs(d.out - usable) < 1e-9);
  assert.ok(Math.abs(d.low - T.spec.reserve) < 1e-9, 'ends at the reserve');
  assert.deepEqual(d.hours.filter((h) => h.state === 'charge').map((h) => h.i), [10, 11], 'full after two hours at 20 kW');
  assert.deepEqual(d.hours.filter((h) => h.state === 'run').map((h) => h.i), [19, 20]);
  assert.ok(Math.abs(Math.max(...d.hours.map((h) => h.soc)) - 1) < 1e-9);
  assert.equal(d.peakHour, null);
  assert.equal(d.peakMissed, false);
  assert.ok(d.hours.every((h) => !h.peak));
  // An average day times 365 is close to the simulated year, not equal to it.
  const perYear = d.hours[23].cash * 365;
  assert.ok(Math.abs(perYear - tz('LZ_AEN').energyUsdPerYear) / tz('LZ_AEN').energyUsdPerYear < 0.3, perYear + ' vs ' + tz('LZ_AEN').energyUsdPerYear);
});

test('texas load: energy only; the missing capacity and transmission lines are null, never zero dollars', () => {
  const L = C.load(tz('LZ_WEST'), null, 100, 0.9);
  assert.equal(L.capacity, null);
  assert.equal(L.transmission, null);
  assert.ok(Math.abs(L.total - L.energy) < 1e-6);
});

test('sky: a color pair for every hour, dark at night and light at noon', () => {
  const lum = (c) => parseInt(c.slice(1, 3), 16) + parseInt(c.slice(3, 5), 16) + parseInt(c.slice(5, 7), 16);
  for (let h = 0; h < 24; h++) for (const c of C.sky(h)) assert.match(c, /^#[0-9a-f]{6}$/);
  assert.ok(lum(C.sky(12)[0]) > lum(C.sky(2)[0]) * 3);
  assert.equal(C.daylight(2), 0);
  assert.equal(C.daylight(12), 1);
});

test('load: a large load pays energy, capacity and transmission; Ohio transmission is fixed', () => {
  const rate = V.capacity.deliveryYears[0].usdPerMwDay;
  const L = C.load(zone('COMED'), rate, 100, 0.9);
  assert.ok(Math.abs(L.energy - 100 * zone('COMED').avgRtUsdPerMwh * 8760 * 0.9) < 1e-6);
  assert.ok(Math.abs(L.capPerMw - rate * 365) < 1e-9);
  assert.equal(L.txFixed, false);
  assert.ok(Math.abs(L.avoidedPerMw - (L.capPerMw + L.txPerMw)) < 1e-9);
  assert.ok(Math.abs(L.total - (L.energy + L.capacity + L.transmission)) < 1e-6);
  const ohio = C.load(zone('ATSI'), rate, 100, 0.9);
  assert.equal(ohio.txFixed, true);
  assert.ok(ohio.transmission > 0, 'still paid');
  assert.ok(Math.abs(ohio.avoidedPerMw - ohio.capPerMw) < 1e-9, 'but not avoidable');
});

test('fund: one battery\'s PJM value feeds the debt model; starting inputs are the published figures', () => {
  const v = P.valueZone(zone('COMED'), {}), base = C.fundBase(D);
  assert.equal(base.capexPerKwh, 350);
  const raw = C.fundRaw(D, v);
  assert.equal(raw.upfront, 695);
  assert.equal(raw.memberFeeMonthly, 19);
  assert.equal(raw.retailMarginMonthly, 0);
  assert.equal(raw.arbPerYear, v.energy);
  assert.ok(Math.abs(raw.tollPerKwYear * raw.kw - (v.capacity + v.transmission)) < 1e-9);
  const r = C.fund(F, D, v);
  assert.ok(r.debt > 0 && r.debt < r.netCapex, 'cash flow supports part of the cost');
  assert.equal(r.binding, 'dscr');
  assert.ok(Math.abs(r.debt + r.equity - r.netCapex) < 1e-6);
});

test('fund: a utility that pays more supports more debt, and the funded cost is the break-even', () => {
  const comed = P.valueZone(zone('COMED'), {}), pseg = P.valueZone(zone('PSEG'), {});
  assert.ok(C.fund(F, D, pseg).debt > C.fund(F, D, comed).debt);
  const cost = C.fundedCost(F, D, comed);
  assert.ok(cost > 0 && cost < 350, 'below the published cost: ' + cost);
  assert.ok(C.fund(F, D, comed, { capexPerKwh: cost - 1 }).equity < 0.5);
  assert.ok(C.fund(F, D, comed, { capexPerKwh: cost + 5 }).equity > 0.5);
});

test('page: the homepage loads its parts, links the other tools, and keeps the independence line', () => {
  const html = fs.readFileSync(root('one-day.html'), 'utf8'); // the one-day page, shelved 2026-11-20
  for (const f of ['vendor/carbon/styles.min.css', 'shell.css', 'nav.js', 'day.css', 'pjm-core.js', 'finance-core.js', 'day-core.js', 'day.js', 'day-scene.js']) assert.ok(html.includes('/' + f), f);
  for (const href of ['/', '/five', '/about', '/privacy', '/sources']) assert.ok(html.includes('href="' + href + '"'), href);
  assert.match(html, /id="stage-canvas" hidden/);
  assert.match(html, /id="stage-fallback"/);
  assert.match(html, /<input id="hour" type="range" min="0" max="23"/);
  assert.match(html, /Not affiliated with Base Power/);
  assert.equal((html.match(/role="tab"/g) || []).length, 4);
  for (const f of ['one-day.html', 'day.css', 'day.js', 'day-core.js', 'day-scene.js', 'scripts/day-ercot.cjs', 'data/day-ercot.json']) {
    assert.ok(!fs.readFileSync(root(f), 'utf8').includes(String.fromCharCode(0x2014)), f + ' has no em dash');
  }
  assert.match(html, /id="chart"/);
  assert.ok(!fs.readFileSync(root('day.css'), 'utf8').includes('Bricolage'), 'one typeface');
  assert.match(html, /class="cds--tabs"/);
  assert.match(html, /class="cds--data-table/);
  assert.ok(!fs.readFileSync(root('day.css'), 'utf8').includes('fonts.googleapis'), 'fonts are self-hosted');
  assert.ok(!html.includes('fonts.googleapis'), 'fonts are self-hosted');
});

test('design language: Carbon is vendored with no outside URLs, and every page has the shared header', () => {
  const carbon = fs.readFileSync(root('vendor/carbon/styles.min.css'), 'utf8');
  assert.ok(!/url\(https?:/.test(carbon), 'no font or image is fetched from another site');
  assert.ok(!carbon.includes('@font-face{'), 'fonts are declared in shell.css');
  assert.ok(carbon.includes('.cds--data-table') && carbon.includes('.cds--tabs'));
  const shell = fs.readFileSync(root('shell.css'), 'utf8');
  for (const w of [300, 400, 600]) {
    assert.ok(shell.includes('/fonts/ibm-plex-sans-latin-' + w + '-normal.woff2'));
    assert.ok(fs.existsSync(root('fonts/ibm-plex-sans-latin-' + w + '-normal.woff2')));
  }
  const header = /<!--mw-header-->[\s\S]*?<!--\/mw-header-->/.exec(fs.readFileSync(root('index.html'), 'utf8'))[0];
  for (const href of ['/markets', '/utilities', '/supplychain', '/financing', '/', '/about']) assert.ok(header.includes('href="' + href + '"'), href); // the five tools (Onboarding is the front door), then About
  const footer = /<!--mw-footer-->[\s\S]*?<!--\/mw-footer-->/.exec(fs.readFileSync(root('index.html'), 'utf8'))[0];
  for (const href of ['/permits', '/five']) assert.ok(footer.includes('href="' + href + '"'), href + ' stays linked from every page'); // the permit clock and the five-tools page
  const pages = fs.readdirSync(root('.')).filter((f) => f.endsWith('.html')).concat(fs.readdirSync(root('notes')).map((f) => 'notes/' + f).filter((f) => f.endsWith('.html')));
  let shared = 0;
  for (const f of pages) {
    const html = fs.readFileSync(root(f), 'utf8');
    if (!html.includes('class="mw-header"')) continue;
    shared += 1;
    assert.ok(html.includes(header), f + ' has the same header as the homepage');
    assert.ok(html.includes('/shell.css') && html.includes('/nav.js'), f + ' loads the shell');
    assert.ok(!html.includes('class="site-top"'), f + ' has no old header');
  }
  assert.ok(shared >= 28, shared + ' pages share the header');
});

test('page: the PJM ranking stays at /pjm, unlisted since 2026-11-20', () => {
  const pjm = fs.readFileSync(root('pjm.html'), 'utf8');
  assert.match(pjm, /<link rel="canonical" href="https:\/\/megawatt\.fun\/pjm">/);
  const vercel = JSON.parse(fs.readFileSync(root('vercel.json'), 'utf8'));
  assert.ok(!vercel.redirects.some((r) => r.source === '/pjm'));
  assert.doesNotMatch(fs.readFileSync(root('sitemap.xml'), 'utf8'), /megawatt\.fun\/pjm</);
  assert.match(pjm, /<meta name="robots" content="noindex">/);
});

test('frame: every page carries the same header and footer, and loads the shared shell', () => {
  const fs2 = require('node:fs'), path2 = require('node:path'), root2 = path2.join(__dirname, '..');
  const block = (html, name) => { const m = new RegExp('<!--' + name + '-->[^]*?<!--/' + name + '-->').exec(html); return m ? m[0] : null; };
  const home = fs2.readFileSync(path2.join(root2, 'index.html'), 'utf8'), header = block(home, 'mw-header'), footer = block(home, 'mw-footer');
  assert.ok(header && footer);
  const pages = fs2.readdirSync(root2).filter((f) => f.endsWith('.html') && f !== 'essay.html').concat(fs2.readdirSync(path2.join(root2, 'notes')).filter((f) => f.endsWith('.html')).map((f) => 'notes/' + f));
  assert.ok(pages.length >= 30);
  for (const f of pages) {
    const html = fs2.readFileSync(path2.join(root2, f), 'utf8');
    assert.equal(block(html, 'mw-header'), header, f + ' header');
    assert.equal(block(html, 'mw-footer'), footer, f + ' footer');
    assert.ok(html.includes('/shell.css'), f + ' loads shell.css');
    assert.ok(html.includes('/nav.js'), f + ' loads nav.js');
    assert.ok(!html.includes('class="site-bottom"') && !html.includes('class="foot-links"'), f + ' has no footer of its own');
    assert.ok(html.indexOf('<!--mw-footer-->') > html.lastIndexOf('</main>'), f + ' footer comes after the page');
  }
  const shell = fs2.readFileSync(path2.join(root2, 'shell.css'), 'utf8');
  assert.match(shell, /html body \{ margin: 0 !important; padding: 0 !important;/);
  assert.match(shell, /body > main:not\(\.mw-full\) \{[^}]*max-width: 66rem !important/);
  assert.match(shell, /scrollbar-gutter: stable/);
});
