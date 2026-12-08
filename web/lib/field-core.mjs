// The field line engine. One idea, borrowed from Base Power's post on its factory software
// (basepowercompany.com/inside/building-the-software-behind-bases-factory) and pointed at the field:
//
//   a process definition is a recipe: the ordered steps a home goes through to get a working battery;
//   a unit is one home following that recipe;
//   an event is the evidence that a unit reached a step: a date.
//
// run(definition, units, asOf) turns those into what an operator looks at: how many units wait at each station, how long
// each handoff takes, which units are stuck, and one headline number. It is a pure function with no I/O, so the same
// code runs at build time on public records, in the browser on a file someone loads, and under `node --test`.
//
// A step is only measured when the data has evidence for it. Public city records show three of Austin's seven steps;
// a file with more dates (install, permission to operate) lights the others up without any change here.

const DAY = 86400000;
export const WINDOWS = [30, 45, 60, 90];
export const MIN_SHARE = 15;   // a percentage from fewer units than this is not reported
export const MIN_FOLLOWED = 5; // a finish curve is not drawn past the day when fewer units than this are still being followed
export const STUCK_AFTER = 90; // days waiting at one station before a unit is listed as stuck
export const MAX_ROWS = 200000;

const toDay = (s) => {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const t = Date.parse(s + 'T00:00:00Z');
  return Number.isNaN(t) || new Date(t).toISOString().slice(0, 10) !== s ? null : t / DAY;
};
const median = (a) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const pct = (a, p) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * p))]; };
const round = (n, d = 4) => (n == null ? null : Math.round(n * 10 ** d) / 10 ** d);

/** Keys sorted at every level, so two definitions with the same content always print the same. */
export function canonical(value) {
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (value && typeof value === 'object') return '{' + Object.keys(value).sort().map((k) => JSON.stringify(k) + ':' + canonical(value[k])).join(',') + '}';
  return JSON.stringify(value);
}

/** A short fingerprint of a definition's content (FNV-1a, 64 bit). Change one character of the recipe and it changes.
    It identifies a version; it is not a security hash. */
export function fingerprint(definition) {
  let h = 0xcbf29ce484222325n;
  for (const b of new TextEncoder().encode(canonical(definition))) { h ^= BigInt(b); h = (h * 0x100000001b3n) & 0xffffffffffffffffn; }
  return h.toString(16).padStart(16, '0');
}

/** Checks a definition and returns the problems in plain words. An empty list means it can be run. */
export function checkDefinition(d) {
  const out = [];
  if (!d || typeof d !== 'object') return ['The process definition is not an object.'];
  if (!d.id || typeof d.id !== 'string') out.push('The definition needs an "id".');
  if (!Number.isInteger(d.version) || d.version < 1) out.push('The definition needs a whole-number "version" of 1 or more.');
  if (!Array.isArray(d.steps) || d.steps.length < 2) return out.concat('The definition needs at least two steps.');
  const seen = new Set();
  d.steps.forEach((s, i) => {
    if (!s || !s.id || !/^[a-z][a-z0-9_]*$/.test(s.id)) out.push(`Step ${i + 1} needs an "id" in lower case letters, digits or underscores.`);
    else if (seen.has(s.id)) out.push(`Step id "${s.id}" is used twice.`);
    else seen.add(s.id);
    if (s && !s.label) out.push(`Step ${i + 1} needs a "label".`);
  });
  return out;
}

/** Units from the compact public file: { columns: ['zip', stepId, ...], units: [[zip, date, ...], ...] }. */
export function unitsFromTable(table) {
  const cols = table.columns;
  return table.units.map((row) => {
    const u = { zip: row[0] || 'other', crew: null, events: {} };
    for (let i = 1; i < cols.length; i++) if (row[i]) u.events[cols[i]] = row[i];
    return u;
  });
}

/** Units from a CSV a person loads. Columns: zip, optional unit_id and crew, then one column per step id holding
    a date as YYYY-MM-DD (blank when the unit has not reached that step). Problems come back as plain sentences. */
export function parseCsv(text, definition) {
  const errors = [], units = [];
  const lines = String(text).replace(/^﻿/, '').split(/\r?\n/).filter((l) => l.trim() !== '');
  if (lines.length < 2) return { units, errors: ['The file needs a header row and at least one unit.'] };
  if (lines.length - 1 > MAX_ROWS) return { units, errors: [`The file has ${lines.length - 1} rows. The limit is ${MAX_ROWS}.`] };
  const split = (l) => l.split(',').map((c) => c.trim().replace(/^"(.*)"$/, '$1'));
  const head = split(lines[0]).map((h) => h.toLowerCase());
  const stepIds = definition.steps.map((s) => s.id), known = new Set(['zip', 'unit_id', 'crew', ...stepIds]);
  const unknown = head.filter((h) => !known.has(h));
  if (unknown.length) errors.push(`Column${unknown.length > 1 ? 's' : ''} not in this process: ${unknown.join(', ')}. Expected zip, crew, unit_id and any of: ${stepIds.join(', ')}.`);
  if (!head.includes('zip')) errors.push('The file needs a "zip" column.');
  if (!head.some((h) => stepIds.includes(h))) errors.push(`The file needs at least one step column: ${stepIds.join(', ')}.`);
  if (errors.length) return { units, errors };
  let bad = 0;
  for (let n = 1; n < lines.length; n++) {
    const cells = split(lines[n]), u = { zip: '', crew: null, events: {} };
    let ok = true;
    head.forEach((h, i) => {
      const v = cells[i] || '';
      if (h === 'zip') u.zip = v || 'other';
      else if (h === 'crew') u.crew = v || null;
      else if (stepIds.includes(h) && v) {
        if (toDay(v) == null) { ok = false; if (bad < 5) errors.push(`Row ${n + 1}: "${v}" in ${h} is not a date written as YYYY-MM-DD.`); } else u.events[h] = v;
      }
    });
    if (!ok) { bad++; continue; }
    if (Object.keys(u.events).length) units.push(u);
  }
  if (bad > 5) errors.push(`${bad - 5} more rows had dates that could not be read.`);
  return { units, errors };
}

/** The latest date anywhere in a set of units, or null when there is none. A loaded file has no stated "as of" day,
    so its own latest event stands in for it: nothing in the file can then be in the future. */
export function latestDate(units) {
  let last = null;
  for (const u of units) for (const k in u.events || {}) if (last == null || u.events[k] > last) last = u.events[k];
  return last;
}

/**
 * How long a handoff really takes, counting the units that have not finished it yet.
 *
 * A plain median over finished units is too low while a line is ramping up, because the units that have finished are
 * the quick ones. This is the Kaplan-Meier estimate: at each day, of the units still waiting and old enough to have
 * reached that day, what share finished on it. A unit still waiting counts for every day it has waited, then drops out.
 *
 * pairs: [startDay, endDay or null]. Returns the share finished within each window, and the day by which half had
 * finished (null when fewer than half can be said to have finished yet).
 */
export function timeToFinish(pairs, asOf) {
  const obs = pairs.filter((p) => p[1] == null || p[1] >= p[0]).map((p) => (p[1] != null ? { t: p[1] - p[0], done: true } : { t: asOf - p[0], done: false })).filter((o) => o.t >= 0);
  const days = [...new Set(obs.filter((o) => o.done).map((o) => o.t))].sort((x, y) => x - y);
  let alive = 1, half = null, halfAtRisk = 0;
  const curve = [];
  for (const t of days) {
    const atRisk = obs.filter((o) => o.t >= t).length, finished = obs.filter((o) => o.done && o.t === t).length;
    if (!atRisk) break;
    alive *= 1 - finished / atRisk;
    curve.push([t, 1 - alive]);
    if (half == null && alive <= 0.5) { half = t; halfAtRisk = atRisk; }
  }
  const by = (w) => { let v = 0; for (const [t, f] of curve) { if (t <= w) v = f; else break; } return v; };
  const longest = obs.length ? Math.max(...obs.map((o) => o.t)) : 0;
  return { units: obs.length, finished: obs.filter((o) => o.done).length, halfByDay: obs.length >= MIN_SHARE ? half : null,
    shareBy: Object.fromEntries(WINDOWS.map((w) => [w, obs.length >= MIN_SHARE && longest >= w ? round(by(w)) : null])),
    // The whole curve, for drawing: [day, share finished by that day]. Empty when there are too few units to say.
    curve: obs.length >= MIN_SHARE ? curve.map(([t, f]) => [t, round(f)]) : [], longestDays: longest,
    // How many units were still being followed on the day half had finished. A small number means the half day rests on very few units.
    halfAtRisk,
    // The last day on which at least MIN_FOLLOWED units were still being followed. Past it the curve rests on a handful of units.
    followedTo: obs.length >= MIN_FOLLOWED ? obs.map((o) => o.t).sort((x, y) => y - x)[MIN_FOLLOWED - 1] : 0 };
}

function within(pairs, asOf) {
  // pairs: [startDay, endDay or null]. A unit is only scored against a window it is old enough for.
  const out = {};
  for (const w of WINDOWS) {
    const old = pairs.filter((p) => asOf - p[0] >= w), done = old.filter((p) => p[1] != null && p[1] - p[0] <= w);
    out[w] = { eligible: old.length, done: done.length, share: old.length >= MIN_SHARE ? round(done.length / old.length) : null };
  }
  return out;
}

/**
 * @param definition  { id, version, steps: [{ id, label, owner?, evidence? }] }
 * @param units       [{ zip, crew?, events: { stepId: 'YYYY-MM-DD' } }]
 * @param asOf        'YYYY-MM-DD', the day the data was read
 */
export function run(definition, units, asOf) {
  const problems = checkDefinition(definition);
  if (problems.length) throw new Error(problems.join(' '));
  const now = toDay(asOf);
  if (now == null) throw new Error('asOf must be a date written as YYYY-MM-DD.');
  const steps = definition.steps;

  // A step is measured when at least one unit has evidence for it.
  const has = steps.map((s) => units.some((u) => u.events && u.events[s.id]));
  const measured = steps.map((_, i) => i).filter((i) => has[i]);
  if (measured.length < 2) throw new Error('The data needs dates for at least two steps of this process.');
  const lastStep = measured[measured.length - 1], firstStep = measured[0];

  let outOfOrder = 0, future = 0;
  const rows = units.map((u) => {
    const days = steps.map((s) => (u.events && u.events[s.id] ? toDay(u.events[s.id]) : null));
    let at = -1, prev = null, ordered = true;
    for (const i of measured) {
      if (days[i] == null) continue;
      if (prev != null && days[i] < prev) ordered = false;
      if (days[i] > now) future++;
      prev = days[i]; at = i;
    }
    if (!ordered) outOfOrder++;
    return { zip: u.zip || 'other', crew: u.crew || null, days, at, done: days[lastStep] != null };
  }).filter((r) => r.at >= 0);

  const stations = steps.map((s, i) => {
    const waiting = rows.filter((r) => !r.done && r.at === i), ages = waiting.map((r) => now - r.days[i]);
    return { id: s.id, label: s.label, owner: s.owner || null, evidence: s.evidence || null, measured: has[i],
      reached: has[i] ? rows.filter((r) => r.days[i] != null).length : null,
      waiting: has[i] && i !== lastStep ? waiting.length : (has[i] ? 0 : null),
      waitingMedianAge: has[i] && i !== lastStep ? median(ages) : null,
      stuck: has[i] && i !== lastStep ? ages.filter((a) => a > STUCK_AFTER).length : (has[i] ? 0 : null) };
  });

  // Each handoff between two neighbouring measured steps.
  const handoffs = [];
  for (let k = 0; k + 1 < measured.length; k++) {
    const a = measured[k], b = measured[k + 1];
    const started = rows.filter((r) => r.days[a] != null), took = started.filter((r) => r.days[b] != null && r.days[b] >= r.days[a]).map((r) => r.days[b] - r.days[a]);
    handoffs.push({ from: steps[a].id, to: steps[b].id, label: steps[a].label + ' to ' + steps[b].label.toLowerCase(), skipped: steps.slice(a + 1, b).map((s) => s.label),
      started: started.length, finished: took.length, median: median(took), p90: pct(took, 0.9), within: within(started.map((r) => [r.days[a], r.days[b]]), now),
      typical: timeToFinish(started.map((r) => [r.days[a], r.days[b]]), now) });
  }

  const finished = rows.filter((r) => r.done && r.days[firstStep] != null), total = finished.map((r) => r.days[lastStep] - r.days[firstStep]);
  const wip = rows.filter((r) => !r.done);
  const whole = timeToFinish(rows.filter((r) => r.days[firstStep] != null).map((r) => [r.days[firstStep], r.days[lastStep]]), now);

  const group = (key) => {
    const m = new Map();
    for (const r of rows) { const k = r[key]; if (k == null) continue; if (!m.has(k)) m.set(k, []); m.get(k).push(r); }
    return [...m.entries()].map(([k, rs]) => {
      const fin = rs.filter((r) => r.done && r.days[firstStep] != null), open = rs.filter((r) => !r.done);
      const stuck = open.filter((r) => now - r.days[r.at] > STUCK_AFTER);
      return { [key]: k, units: rs.length, finished: fin.length, open: open.length, stuck: stuck.length,
        oldestOpenDays: open.length ? Math.max(...open.map((r) => now - r.days[r.at])) : null,
        medianDays: fin.length >= MIN_SHARE ? median(fin.map((r) => r.days[lastStep] - r.days[firstStep])) : null };
    }).sort((x, y) => y.units - x.units || String(x[key]).localeCompare(String(y[key])));
  };

  // The stuck list: who to look at first. Grouped, so no single home is pointed at.
  const stuckMap = new Map();
  for (const r of wip) {
    const age = now - r.days[r.at];
    if (age <= STUCK_AFTER) continue;
    const k = r.at + '|' + r.zip + '|' + (r.crew || '');
    const e = stuckMap.get(k) || { station: steps[r.at].id, stationLabel: steps[r.at].label, zip: r.zip, crew: r.crew, units: 0, oldestDays: 0 };
    e.units++; e.oldestDays = Math.max(e.oldestDays, age); stuckMap.set(k, e);
  }
  const stuck = [...stuckMap.values()].sort((a, b) => b.units - a.units || b.oldestDays - a.oldestDays);

  // Finished units by week (weeks start on Monday).
  const weekOf = (d) => { const dow = (new Date(d * DAY).getUTCDay() + 6) % 7; return new Date((d - dow) * DAY).toISOString().slice(0, 10); };
  const weeks = new Map();
  for (const r of rows) {
    const s = weekOf(r.days[firstStep] != null ? r.days[firstStep] : r.days[r.at]);
    if (!weeks.has(s)) weeks.set(s, { week: s, started: 0, finished: 0 });
    weeks.get(s).started++;
  }
  for (const r of rows.filter((x) => x.done)) {
    const s = weekOf(r.days[lastStep]);
    if (!weeks.has(s)) weeks.set(s, { week: s, started: 0, finished: 0 });
    weeks.get(s).finished++;
  }

  return {
    process: { id: definition.id, version: definition.version, name: definition.name || definition.id, fingerprint: fingerprint(definition) },
    asOf, units: rows.length,
    measuredSteps: measured.map((i) => steps[i].id), unmeasuredSteps: steps.filter((_, i) => !has[i]).map((s) => s.id),
    headline: { from: steps[firstStep].id, to: steps[lastStep].id, label: steps[firstStep].label + ' to ' + steps[lastStep].label.toLowerCase(), finished: total.length, medianDays: median(total), p90Days: pct(total, 0.9),
      halfByDay: whole.halfByDay, shareBy: whole.shareBy, curve: whole.curve, longestDays: whole.longestDays, halfAtRisk: whole.halfAtRisk, followedTo: whole.followedTo },
    inProgress: wip.length, stuckUnits: wip.filter((r) => now - r.days[r.at] > STUCK_AFTER).length,
    stations, handoffs, stuck, byZip: group('zip'), byCrew: rows.some((r) => r.crew) ? group('crew') : [],
    weeks: [...weeks.values()].sort((a, b) => a.week.localeCompare(b.week)),
    // Records that close in bursts suggest paperwork batches, so an "open" unit may already be done in the field.
    busiestWeek: (() => { const ws = [...weeks.values()], all = ws.reduce((t, w) => t + w.finished, 0), top = ws.reduce((m, w) => (w.finished > m.finished ? w : m), { week: null, finished: 0 }); return { week: top.week, finished: top.finished, shareOfAll: all ? round(top.finished / all) : null }; })(),
    dataProblems: { outOfOrder, future },
  };
}
