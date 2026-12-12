import { MIN_FOLLOWED, run, unitsFromTable } from "./field-core.mjs";
import { loadField } from "./field";
import type { Curve, FieldResult } from "./field-types";
import { drawMap } from "./map";

/** What the front page says about one place: a ZIP code, or the whole city. Every figure comes from the same engine
    as the field line, run over that place's installs alone. */
export type Place = {
  zip: string;            // "78704", or "all" for the city
  units: number;          // installs with a permit application on record
  finished: number;       // passed final inspection
  waiting: number;        // not yet through final inspection
  stuck: number;          // waiting more than 90 days at their current step
  halfByDay: number | null;   // day by which half pass final inspection, counting the ones still waiting
  permitDay: number | null;   // day by which half have their permit issued
  share60: number | null;     // share through final inspection within 60 days
  curve: Curve;           // [day, share finished by that day, to three places], cut where fewer than 5 installs are still followed
  longestDays: number;    // the day the curve is drawn to: the last one with at least 5 installs still followed
};

// A day count for one ZIP code is only shown when it rests on enough installs: at least this many have passed final
// inspection there, and at least this many were still being followed on the day half had passed. Below that the page
// says it is too early, and shows the counts instead. The whole city clears both by a wide margin.
export const MIN_FINISHED = 10;
const solid = (r: FieldResult) => r.headline.finished >= MIN_FINISHED && r.headline.halfAtRisk >= MIN_FOLLOWED;

const place = (zip: string, r: FieldResult): Place => ({
  zip, units: r.units, finished: r.headline.finished, waiting: r.inProgress, stuck: r.stuckUnits,
  halfByDay: solid(r) ? r.headline.halfByDay : null, permitDay: r.handoffs[0]?.typical.halfByDay ?? null, share60: r.headline.shareBy[60] ?? null,
  curve: r.headline.curve.filter(([t]) => t <= r.headline.followedTo).map(([t, s]): [number, number] => [t, Math.round(s * 1000) / 1000]), longestDays: r.headline.followedTo,
});

// Read once per build.
let cache: ReturnType<typeof build> | null = null;
function build() {
  const { definition, table, result } = loadField();
  const units = unitsFromTable(table);
  // A ZIP code is shown when the public file names it (15 installs or more) and the Census outline for it was found.
  const names = [...new Set(units.map((u) => u.zip))].filter((z) => z !== "other" && table.zipShapes[z]).sort();
  const zips = names.map((z) => place(z, run(definition, units.filter((u) => u.zip === z), table.asOf) as FieldResult));
  return { asOf: table.asOf, city: place("all", result), zips, map: drawMap(table.zipShapes, table.zipPoints), source: table.source,
    unnamed: units.filter((u) => !names.includes(u.zip)).length };
}
export const loadZips = () => (cache ??= build());
