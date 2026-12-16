// The /pitch page controller (pitch.js) in a tiny fake DOM: the utility box uses the same matcher as the API,
// a failed Build suggests the closest utility and marks the old sheet stale, and small programs keep their precision.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.join(__dirname, '..');
const P = require('../pitch-core.js');
const MAP = require('../data/expansion-map.json');
const MARKET = require('../data/market-states.json');

function el(id) {
  const e = {
    id, value: '', hidden: true, disabled: false, className: '', textContent: '', innerHTML: '', children: [], attrs: {}, listeners: {}, classes: new Set(),
    get firstChild() { return e.children[0] || null; },
    classList: { add: (c) => e.classes.add(c), remove: (c) => e.classes.delete(c), contains: (c) => e.classes.has(c) },
    setAttribute(k, v) { e.attrs[k] = String(v); }, removeAttribute(k) { delete e.attrs[k]; }, getAttribute(k) { return k in e.attrs ? e.attrs[k] : null; },
    addEventListener(t, f) { (e.listeners[t] = e.listeners[t] || []).push(f); },
    appendChild(c) { e.children.push(c); return c; },
    insertBefore(c) { e.children.unshift(c); if (c.id) REG[c.id] = c; return c; },
    scrollIntoView() {},
    closest() { return 'data-id' in e.attrs ? e : null; },
    fire(t, ev) { (e.listeners[t] || []).forEach((f) => f(Object.assign({ preventDefault() {}, target: e }, ev || {}))); },
  };
  Object.defineProperty(e, 'textContent', {
    get() { return e._text + e.children.map((c) => c.textContent || '').join(''); },
    set(v) { e._text = String(v); e.children = []; },
  });
  e._text = '';
  return e;
}
let REG;
const IDS = ['controls', 'build', 'status', 'utility-list', 'utility', 'mw', 'largeloads', 'print', 'ranking-panel', 'sheet', 'ranking-title', 'ranking-help', 'ranking'];

async function page() {
  REG = {};
  IDS.forEach((id) => { REG[id] = el(id); });
  REG.mw.value = '100';
  const document = {
    readyState: 'complete',
    getElementById: (id) => REG[id] || null,
    createDocumentFragment: () => el(''),
    createElement: () => el(''),
    createTextNode: (t) => ({ textContent: String(t) }),
    addEventListener() {},
  };
  const files = { '/data/expansion-map.json': MAP, '/data/market-states.json': MARKET };
  const window = { document, print() {} };
  const ctx = vm.createContext({ window, document, fetch: (u) => Promise.resolve({ ok: true, json: () => Promise.resolve(files[u]) }), console, Promise });
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'pitch-core.js'), 'utf8'), ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'pitch.js'), 'utf8'), ctx);
  for (let i = 0; i < 5; i++) await new Promise((r) => setImmediate(r));
  assert.match(REG.status.textContent, /^Ready/);
  return {
    $: REG,
    build(text) { REG.utility.value = text; REG.controls.fire('submit'); },
    type(text) { REG.utility.value = text; REG.utility.fire('input'); },
  };
}

test('page: Build accepts ids, names, aliases and short names in any case, like the API', async () => {
  const pg = await page();
  const cases = { CoServ: 'CoServ Electric', '5078-TX': 'CoServ Electric', 'coserv electric': 'CoServ Electric', 'Austin Energy': 'Austin Energy', Oncor: 'Oncor', ComEd: 'Commonwealth Edison', 'Oncor, TX': 'Oncor' };
  for (const [typed, shown] of Object.entries(cases)) {
    pg.build(typed);
    assert.equal(pg.$.status.className, 'pt-status', typed + ': ' + pg.$.status.textContent);
    assert.equal(pg.$.sheet.hidden, false);
    assert.ok(pg.$.sheet.innerHTML.includes(shown), typed);
  }
});

test('page: a failed Build names the closest utility, offers it as a button, and marks the old sheet stale', async () => {
  const pg = await page();
  pg.build('Austin Energy');
  assert.equal(pg.$.print.disabled, false);
  pg.build('Austin Enrgy');
  assert.match(pg.$.status.className, /notice-red/);
  assert.match(pg.$.status.textContent, /No utility called "Austin Enrgy"\. Did you mean Austin Energy, TX/);
  const btn = pg.$.status.children.find((c) => c.attrs && c.attrs['data-id']);
  assert.equal(btn.attrs['data-id'], '1015-TX');
  assert.ok(pg.$.sheet.classes.has('pt-stale'));
  assert.equal(pg.$.print.disabled, true, 'a stale sheet cannot be printed');
  assert.match(pg.$.sheet.children[0].textContent, /^Out of date: this sheet is still for Austin Energy, TX, not "Austin Enrgy"/);
  // Clicking the suggestion builds it and clears the stale mark.
  pg.$.status.fire('click', { target: btn });
  assert.ok(!pg.$.sheet.classes.has('pt-stale'));
  assert.equal(pg.$.print.disabled, false);
  assert.match(pg.$.status.textContent, /^Ready/);
  // Ambiguous names list choices; a bare state offers its top-ranked utility.
  pg.build('AEP Texas');
  assert.match(pg.$.status.textContent, /matches 2 utilities\. Pick one:/);
  assert.equal(pg.$.status.children.filter((c) => c.attrs && c.attrs['data-id']).length, 2);
  pg.build('GA');
  assert.match(pg.$.status.textContent, /GA is a state\. Pick one of its utilities from the list\. Top of its call ranking: /);
  pg.build('');
  assert.match(pg.$.status.textContent, /^Type a utility name/);
  pg.build('x'.repeat(300));
  assert.match(pg.$.status.textContent, /longer than 200 characters/);
  // Typing a name that matches rebuilds the sheet as before.
  pg.type('Oncor');
  assert.ok(!pg.$.sheet.classes.has('pt-stale'));
  assert.ok(pg.$.sheet.innerHTML.includes('Oncor'));
});

test('page: a tiny program shows kW and kWh and says it was rounded up to one battery', async () => {
  const pg = await page();
  pg.$.mw.value = '0.0001';
  pg.build('5078-TX');
  const h = pg.$.sheet.innerHTML;
  assert.ok(!/0\.0 MW/.test(h), 'no "0.0 MW"');
  assert.ok(h.includes('<dd>20 kW</dd>'), 'nameplate in kW');
  assert.ok(h.includes('<dd>39.2 kWh</dd>'), 'energy in kWh');
  assert.ok(h.includes('rounded up to whole batteries from your 0.1 kW'));
  assert.ok(h.includes('You asked for 0.1 kW. Batteries come whole, so this is 1 battery at 20 kW each: 20 kW nameplate, rounded up.'));
  assert.ok(!h.includes('$0.0M'), 'landed cost under $1M is shown in dollars');
  pg.$.mw.value = '100';
  pg.$.mw.fire('input');
  assert.ok(pg.$.sheet.innerHTML.includes('<dd>100 MW</dd>'));
  assert.ok(!pg.$.sheet.innerHTML.includes('rounded up'));
});

test('core: every short name points at a real row, and the matcher caps input length', () => {
  const ids = new Set(MAP.utilities.map((u) => u.id));
  for (const id of Object.keys(P.SHORT_NAMES)) assert.ok(ids.has(id), id);
  const idx = P.utilityIndex(MAP.utilities);
  assert.deepEqual(P.matchUtility(idx, 'A'.repeat(201)), { tooLong: true, suggestion: null });
  assert.equal(P.matchUtility(idx, 'Oncor').u.id, '44372-TX');
  assert.equal(P.matchUtility(idx, 'oncor electric delivery').u.id, '44372-TX');
  assert.equal(P.matchUtility(idx, 'Austin Enrgy', null, { suggest: false }).suggestion, null);
  assert.equal(P.clip('abc'), 'abc');
  assert.equal(P.clip('x'.repeat(100)), 'x'.repeat(60) + '... (100 characters)');
  const t = Date.now();
  P.matchUtility(idx, 'Q'.repeat(200));
  assert.ok(Date.now() - t < 200, 'a 200-character miss is quick');
});

test('page: ComEd shows the Illinois VPP route with cited sources, every sheet shows a labeled accredited MW, and the intro is neutral', async () => {
  const pg = await page();
  pg.build('ComEd');
  const html = pg.$.sheet.innerHTML;
  assert.match(html, /pt-vpp/);
  assert.match(html, /16-107\.9/);
  assert.ok(!/Wires-only utility\./.test(html));
  assert.match(html, /ilga\.gov\/documents\/legislation\/PublicActs\/104\/104-0458\.htm/);
  assert.match(html, /pt-accredited/);
  assert.match(html, /Illustration, not this utility&#39;s rule|Illustration, not this utility's rule/);
  assert.match(html, /nyiso\.com/);
  assert.match(html, /6 utility partners/);
  // Every [n] reference points at a listed source.
  const refs = [...html.matchAll(/href="#src-(\d+)"/g)].map((m) => Number(m[1]));
  const listed = [...html.matchAll(/id="src-(\d+)"/g)].map((m) => Number(m[1]));
  assert.ok(refs.length && refs.every((n) => listed.includes(n)));
  pg.build('PECO');
  assert.match(pg.$.sheet.innerHTML, /House Bill 2264/);
  const pageHtml = fs.readFileSync(path.join(ROOT, 'utilities.html'), 'utf8');
  assert.ok(!/in the shape Base Power sells/.test(pageHtml));
});

test('page: opens on a finished case for a utility that is not a Base partner yet', async () => {
  const pg = await page();
  assert.equal(pg.$.sheet.hidden, false, 'no button press needed');
  assert.equal(pg.$.print.disabled, false);
  const h = pg.$.sheet.innerHTML;
  assert.match(h, /<h2 class="pt-headline">Offer Pedernales Electric Cooperative a way to cut its summer peak\.<\/h2>/);
  assert.equal(P.partnerOf('14626-TX'), null);
  // The top holds the answer, four numbers and three questions; everything else is folded.
  const top = h.slice(0, h.indexOf('<details'));
  assert.equal((top.match(/<dd>/g) || []).length, 4);
  assert.equal((top.match(/<li>/g) || []).length, 3);
  for (const word of ['SAIDI', '4CP', 'nameplate', 'accredited', 'ISO']) assert.ok(!top.includes(word), 'no trade term up top: ' + word);
});

test('page: CPS Energy shows the battery program it already runs, with its source', async () => {
  const pg = await page();
  pg.build('CPS Energy');
  assert.match(pg.$.sheet.innerHTML, /Know before you call:.*\$10 bill credit/);
  assert.match(pg.$.sheet.innerHTML, /cpsenergy\.com/);
});

test('core: every utility gets a plain case whose advice matches its offer rule', () => {
  for (const u of MAP.utilities) {
    const pc = P.signalPercentiles(u, MAP.utilities);
    const sig = P.strongestSignal(pc);
    const pick = P.pickOffer(u, pc, { terms: P.publicTerms() });
    const c = P.plainCase(u, pick, sig);
    assert.ok(c.title && c.why && c.ask.length === 3, u.id);
    assert.doesNotMatch(c.title + c.why + c.ask.join(' '), /undefined|null|SAIDI|4CP|nameplate|accredit/, u.id);
    // A company that does not buy power is never offered a supply deal, and a partner is never a cold call.
    if (pick.wires) assert.match(c.title, /not about buying power/, u.id);
    if (P.partnerOf(u.id)) assert.match(c.title, /already runs with Base/, u.id);
    else assert.doesNotMatch(c.title, /already runs with Base/, u.id);
    if (c.homes) assert.ok(sig.pct >= 0.5, u.id);
  }
});

test('Cumberland EMC in Tennessee is a Base partner on the pitch, the market list and the state map', () => {
  assert.ok(P.rankState(MAP.utilities, 'TN', Infinity).some((x) => x.id === '4624-TN' && x.partner && x.rank === null));
  assert.equal(MAP.states.find((s) => s.abbr === 'TN').footprint.status, 'announced');
  assert.match(fs.readFileSync(path.join(ROOT, 'market.js'), 'utf8'), /BASE_PARTNERS = new Set\(\[[^\]]*'4624-TN'/);
});

test('page: part of a name opens the utility, and several hits are offered biggest first', async () => {
  const pg = await page();
  for (const [typed, shown] of [['Magic Valley', 'Magic Valley Electric'], ['Pedernales', 'Pedernales'], ['Magic Valley, TX', 'Magic Valley Electric'], ['PEC', 'Pedernales'], ['SCE', 'Southern California Edison']]) {
    pg.build('ComEd');
    pg.build(typed);
    assert.match(pg.$.status.textContent, /^Ready/, typed);
    assert.ok(pg.$.sheet.innerHTML.includes(shown), typed);
  }
  pg.build('Consumers');
  assert.match(pg.$.status.textContent, /"Consumers" matches \d+ utilities\. Pick one/);
  assert.equal(pg.$.status.children.find((c) => c.attrs && c.attrs['data-id']).attrs['data-id'], '4254-MI');
  // Half a word and a typo both ask, they never guess.
  pg.build('Scen');
  assert.doesNotMatch(pg.$.status.textContent, /^Ready/);
  pg.build('Pedernals');
  assert.match(pg.$.status.textContent, /No utility called "Pedernals"\. Did you mean Pedernales Electric Cooperative, Inc, TX/);
  pg.build('zzzzzz');
  assert.match(pg.$.status.textContent, /No utility called "zzzzzz"/);
});

test('marking large customers changes the one-page case for every kind of utility', () => {
  const all = JSON.parse(require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'data', 'expansion-map.json'), 'utf8')).utilities;
  for (const [id, also] of [['4110-IL', /Illinois law/], ['44372-TX', /does not buy it/], ['14626-TX', /large customers/]]) {
    const u = all.find((x) => x.id === id), pc = P.signalPercentiles(u, all);
    const c = P.plainCase(u, P.pickOffer(u, pc, { largeLoads: true }), P.strongestSignal(pc));
    assert.match(c.title, /faster way to connect its large customers/, id);
    assert.match(c.why, also, id);
    assert.match(c.ask[0], /large customers/, id);
    assert.doesNotMatch(P.plainCase(u, P.pickOffer(u, pc), P.strongestSignal(pc)).title, /large customers/, id);
  }
});
