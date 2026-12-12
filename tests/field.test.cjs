// The field line engine (web/lib/field-core.mjs): a process definition, units and dated events in; stations out.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = (f) => path.join(__dirname, '..', f);
const load = () => import('../web/lib/field-core.mjs');
const DEF = JSON.parse(fs.readFileSync(root('data/field/processes/austin-tx.v1.json'), 'utf8'));
const TABLE = JSON.parse(fs.readFileSync(root('data/field/austin-tx.units.json'), 'utf8'));
const CLOCK = JSON.parse(fs.readFileSync(root('data/permit-clock.json'), 'utf8'));
const unit = (zip, applied, permit, inspection, crew) => ({ zip, crew: crew || null, events: Object.assign({}, applied && { applied }, permit && { permit }, inspection && { inspection }) });

test('fixture, traced by hand: three units on a three-station line', async () => {
  const F = await load();
  const r = F.run(DEF, [
    unit('78704', '2026-08-01', '2026-08-11', '2026-09-10'),   // 10 days, then 30: finished in 40
    unit('78704', '2026-08-03', '2026-08-17'),                 // 14 days, waiting at "permit" for 105 days
    unit('78731', '2026-09-01', '2026-09-21', '2026-10-01'),   // 20 days, then 10: finished in 30
  ], '2026-11-30');
  assert.deepEqual(r.measuredSteps, ['applied', 'permit', 'inspection']);
  assert.deepEqual(r.unmeasuredSteps, ['signed', 'site', 'installed', 'pto']);
  assert.equal(r.units, 3); assert.equal(r.inProgress, 1); assert.equal(r.stuckUnits, 1);
  assert.equal(r.headline.label, 'Permit applied for to final inspection passed');
  assert.equal(r.headline.finished, 2); assert.equal(r.headline.medianDays, 35); assert.equal(r.headline.p90Days, 40);
  assert.equal(r.headline.halfByDay, null, 'three units are too few to estimate from');
  const [h1, h2] = r.handoffs;
  assert.equal(h1.median, 14); assert.equal(h1.finished, 3);
  assert.equal(h2.median, 20); assert.equal(h2.finished, 2); assert.equal(h2.started, 3);
  assert.deepEqual(h2.skipped, ['Battery installed'], 'the handoff says which unmeasured step sits inside it');
  const permit = r.stations.find((s) => s.id === 'permit');
  assert.equal(permit.waiting, 1); assert.equal(permit.waitingMedianAge, 105); assert.equal(permit.stuck, 1);
  assert.equal(r.stations.find((s) => s.id === 'installed').waiting, null, 'no evidence, so no count');
  assert.deepEqual(r.stuck, [{ station: 'permit', stationLabel: 'Permit issued', zip: '78704', crew: null, units: 1, oldestDays: 105 }]);
  assert.equal(r.byZip[0].zip, '78704'); assert.equal(r.byZip[0].open, 1);
});

test('a young unit is never scored as late, and a share from too few units is not reported', async () => {
  const F = await load();
  const many = Array.from({ length: 20 }, () => unit('78704', '2026-08-01', '2026-08-10', '2026-09-01'));  // final 22 days after permit
  const r = F.run(DEF, many.concat([unit('78704', '2026-11-01', '2026-11-20')]), '2026-11-30');           // issued 10 days ago
  const w = r.handoffs[1].within;
  assert.deepEqual(w[30], { eligible: 20, done: 20, share: 1 });
  const few = F.run(DEF, many.slice(0, 5), '2026-11-30').handoffs[1].within[30];
  assert.equal(few.share, null); assert.equal(few.eligible, 5);
});

test('time to finish counts the units still waiting, worked by hand', async () => {
  const F = await load();
  // Ten units start on day 0. Four finish on day 10, two on day 20. Four are still waiting on day 30 (today).
  const pairs = [].concat(Array(4).fill([0, 10]), Array(2).fill([0, 20]), Array(4).fill([0, null]));
  const many = pairs.concat(pairs);                    // 20 units, so shares are reported
  const t = F.timeToFinish(many, 30);
  assert.equal(t.units, 20); assert.equal(t.finished, 12);
  assert.equal(t.shareBy[30], 0.6);                    // 1 - (1 - 8/20) * (1 - 4/12) = 0.6
  assert.equal(t.halfByDay, 20, 'half had finished by day 20');
  assert.equal(t.shareBy[45], null, 'nothing has been watched for 45 days, so nothing is claimed');
  // A plain median over the finished units alone would say 10 days.
  // Waiting units that are young do not drag the answer down: add 20 that started yesterday.
  const young = F.timeToFinish(many.concat(Array(20).fill([29, null])), 30);
  assert.equal(young.shareBy[30], 0.6); assert.equal(young.halfByDay, 20);
  assert.equal(F.timeToFinish(pairs.slice(0, 5), 30).halfByDay, null, 'too few units to say');
});

test('more evidence lights up more stations without changing the engine', async () => {
  const F = await load();
  const u = { zip: '78704', crew: 'Crew A', events: { signed: '2026-07-01', applied: '2026-07-10', permit: '2026-07-20', installed: '2026-08-01', inspection: '2026-08-10', pto: '2026-08-20' } };
  const r = F.run(DEF, [u, Object.assign({}, u, { crew: 'Crew B', events: Object.assign({}, u.events, { pto: undefined }) })], '2026-11-30');
  assert.deepEqual(r.unmeasuredSteps, ['site']);
  assert.equal(r.handoffs.length, 5, 'six measured steps make five handoffs');
  assert.equal(r.headline.label, 'Customer signs to permission to operate');
  assert.equal(r.headline.medianDays, 50); assert.equal(r.headline.finished, 1);
  assert.deepEqual(r.byCrew.map((c) => [c.crew, c.open]), [['Crew A', 0], ['Crew B', 1]]);
});

test('a definition has a fingerprint that follows its content, not its key order', async () => {
  const F = await load();
  const a = F.fingerprint(DEF), shuffled = { steps: DEF.steps, name: DEF.name, version: DEF.version, id: DEF.id, status: DEF.status };
  assert.match(a, /^[0-9a-f]{16}$/);
  assert.equal(F.fingerprint(shuffled), a);
  const changed = JSON.parse(JSON.stringify(DEF)); changed.steps[3].owner = 'Someone else';
  assert.notEqual(F.fingerprint(changed), a);
  assert.deepEqual(F.checkDefinition(DEF), []);
  assert.ok(F.checkDefinition({ id: 'x', version: 1, steps: [{ id: 'a', label: 'A' }, { id: 'a', label: 'B' }] }).some((m) => /used twice/.test(m)));
  const draft = JSON.parse(fs.readFileSync(root('data/field/processes/houston-tx.draft.json'), 'utf8'));
  assert.deepEqual(F.checkDefinition(draft), [], 'a second city is only a second definition');
});

test('a loaded CSV is read strictly and problems come back in plain words', async () => {
  const F = await load();
  const good = F.parseCsv('zip,crew,applied,permit,inspection\n78704,Crew A,2026-08-01,2026-08-11,2026-09-10\n78731,Crew B,2026-08-03,2026-08-17,\n', DEF);
  assert.deepEqual(good.errors, []); assert.equal(good.units.length, 2); assert.equal(good.units[1].events.inspection, undefined);
  assert.match(F.parseCsv('zip,applied,permit\n78704,08/01/2026,2026-08-11\n', DEF).errors[0], /Row 2: "08\/01\/2026" in applied is not a date written as YYYY-MM-DD/);
  assert.match(F.parseCsv('zip,applied,address\n78704,2026-08-01,1 Main St\n', DEF).errors[0], /not in this process: address/);
  assert.match(F.parseCsv('applied,permit\n2026-08-01,2026-08-11\n', DEF).errors[0], /needs a "zip" column/);
  assert.match(F.parseCsv('zip,applied\n78704,2026-02-30\n', DEF).errors[0], /not a date/);
});

test('the public Austin file: agrees with the permit clock, and holds nothing below the ZIP code', async () => {
  const F = await load();
  const r = F.run(DEF, F.unitsFromTable(TABLE), TABLE.asOf);
  assert.equal(TABLE.asOf, CLOCK.asOf, 'both files were read from the city on the same day');
  assert.equal(r.units, CLOCK.base.permits);
  assert.equal(r.handoffs[0].median, CLOCK.base.step1.median);
  assert.equal(r.handoffs[0].p90, CLOCK.base.step1.p90);
  assert.equal(r.handoffs[1].median, CLOCK.base.step2Finished.median);
  // The field line counts every install with no final inspection as still waiting. The permit clock counts a permit as open only
  // when the city lists it as Active, so a permit in another status (one was "Under AE Review" on 10 Dec 2026) is waiting but not open.
  assert.equal(r.inProgress, CLOCK.base.permits - CLOCK.base.step2Finished.n);
  assert.ok(CLOCK.open.total <= r.inProgress, 'open permits are a subset of the installs still waiting');
  assert.equal(r.stuckUnits, CLOCK.open.buckets.find((b) => b.label.startsWith('Over')).n);
  for (const w of F.WINDOWS) assert.equal(r.handoffs[1].within[w].done, CLOCK.base.within[w].done, 'final within ' + w + ' days');
  assert.ok(r.headline.halfByDay > r.headline.medianDays, 'counting the units still waiting gives a longer, more honest wait than the finished ones alone');
  assert.ok(r.busiestWeek.finished > 0 && r.busiestWeek.shareOfAll > 0 && r.busiestWeek.shareOfAll <= 1);
  assert.equal(Object.keys(TABLE.zipShapes).length >= Object.keys(TABLE.zipPoints).length, true, 'every counted ZIP code has an outline');
  assert.equal(r.dataProblems.outOfOrder, 0);
  assert.deepEqual(TABLE.columns, ['zip', 'applied', 'permit', 'inspection']);
  for (const u of TABLE.units) { assert.equal(u.length, 4); assert.match(u[0], /^(\d{5}|other)$/); }
  const counts = {}; TABLE.units.forEach((u) => { counts[u[0]] = (counts[u[0]] || 0) + 1; });
  for (const z of Object.keys(counts)) if (z !== 'other') assert.ok(counts[z] >= 15, 'ZIP ' + z + ' has at least 15 units');
  assert.deepEqual(Object.keys(TABLE).sort(), ['asOf', 'built', 'columns', 'privacy', 'process', 'shapeSource', 'source', 'units', 'zipPoints', 'zipShapes'], 'no other fields ride along');
  for (const [z, p] of Object.entries(TABLE.zipPoints)) { assert.ok(counts[z] >= 15); assert.equal(p.length, 2); assert.ok(String(p[0]).length <= 6, 'points are rounded to about 100 m and are a ZIP average, not a home'); }
  for (const f of ['web/lib/field-core.mjs', 'scripts/field-units.py', 'data/field/processes/austin-tx.v1.json', 'data/field/processes/houston-tx.draft.json']) assert.ok(!fs.readFileSync(root(f), 'utf8').includes(String.fromCharCode(0x2014)), f + ' has no em dash');
});

test('a loaded file is measured as of its own latest date, so nothing in it is in the future', async () => {
  const C = await import(require('node:url').pathToFileURL(root('web/lib/field-core.mjs')).href);
  const def = JSON.parse(fs.readFileSync(root('data/field/processes/austin-tx.v1.json'), 'utf8'));
  const csv = ['zip,applied,permit,inspection', '78704,2027-01-05,2027-01-20,', '78704,2027-01-10,2027-01-22,2027-02-15', '78745,2027-02-01,,'].join(String.fromCharCode(10));
  const parsed = C.parseCsv(csv, def);
  assert.equal(C.latestDate(parsed.units), '2027-02-15');
  assert.equal(C.latestDate([]), null);
  const r = C.run(def, parsed.units, C.latestDate(parsed.units));
  assert.equal(r.asOf, '2027-02-15');
  assert.equal(r.units, 3);
  for (const u of r.stuck) assert.ok(u.days >= 0);
  assert.equal(r.inProgress, 2, 'the two units without a final inspection are still in progress, not dropped as future');
});

test('the finish curve rises to the headline, and one ZIP code alone is measured the same way', async () => {
  const C = await import(require('node:url').pathToFileURL(root('web/lib/field-core.mjs')).href);
  const def = JSON.parse(fs.readFileSync(root('data/field/processes/austin-tx.v1.json'), 'utf8'));
  const table = JSON.parse(fs.readFileSync(root('data/field/austin-tx.units.json'), 'utf8'));
  const units = C.unitsFromTable(table), city = C.run(def, units, table.asOf).headline;
  assert.ok(city.curve.length > 10);
  for (let i = 1; i < city.curve.length; i++) { assert.ok(city.curve[i][0] > city.curve[i - 1][0], 'days go up'); assert.ok(city.curve[i][1] >= city.curve[i - 1][1], 'the share finished never falls'); }
  const atHalf = city.curve.find((p) => p[0] === city.halfByDay), before = city.curve.filter((p) => p[0] < city.halfByDay).pop();
  assert.ok(atHalf[1] >= 0.5 && before[1] < 0.5, 'the half day is the first day the curve reaches one half');
  assert.ok(city.halfAtRisk >= 100, 'the city figure rests on many installs still being followed');
  let total = 0;
  for (const z of new Set(units.map((u) => u.zip))) {
    const own = units.filter((u) => u.zip === z), r = C.run(def, own, table.asOf);
    assert.equal(r.units, own.length); total += r.units;
    assert.ok(r.headline.finished <= r.units && r.headline.halfAtRisk <= r.units);
    if (r.headline.halfByDay != null) assert.ok(r.headline.halfAtRisk >= 1 && r.headline.halfByDay <= r.headline.longestDays);
  }
  assert.equal(total, units.length, 'every install is in exactly one ZIP code group');
  assert.ok(city.followedTo > city.halfByDay && city.followedTo <= city.longestDays, 'the curve is followed past the half day');
  const tail = C.timeToFinish(Array.from({ length: 20 }, (_, i) => [0, i < 6 ? 10 + i : null]), 100);
  assert.equal(tail.followedTo, 100, 'fourteen still waiting at day 100, so the curve can be drawn that far');
  assert.equal(C.timeToFinish([[0, 5], [0, 6], [0, 7], [0, 8], [0, 9], [0, 50]], 60).followedTo, 6, 'five units are still followed on day 6, four on day 7');
  const few = C.timeToFinish([[0, 5], [0, 6], [0, null]], 30);
  assert.deepEqual(few.curve, [], 'no curve from a handful of units');
  assert.equal(few.halfByDay, null);
});
