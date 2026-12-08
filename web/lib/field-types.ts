// Shapes for the field line. The engine itself is plain JavaScript (lib/field-core.mjs) so that Node tests and the
// browser run the very same file; these types describe what it takes and returns.
export type Step = { id: string; label: string; owner?: string | null; evidence?: string | null };
export type Definition = { id: string; version: number; name?: string; status?: string; steps: Step[] };
export type Unit = { zip: string; crew?: string | null; events: Record<string, string> };
export type Within = { eligible: number; done: number; share: number | null };
export type Curve = [number, number][];
export type Typical = { units: number; finished: number; halfByDay: number | null; shareBy: Record<number, number | null>; curve: Curve; longestDays: number; halfAtRisk: number; followedTo: number };
export type Group = { units: number; finished: number; open: number; stuck: number; oldestOpenDays: number | null; medianDays: number | null };
export type FieldResult = {
  process: { id: string; version: number; name: string; fingerprint: string };
  asOf: string; units: number; measuredSteps: string[]; unmeasuredSteps: string[];
  headline: { from: string; to: string; label: string; finished: number; medianDays: number | null; p90Days: number | null; halfByDay: number | null; shareBy: Record<number, number | null>; curve: Curve; longestDays: number; halfAtRisk: number; followedTo: number };
  inProgress: number; stuckUnits: number;
  stations: { id: string; label: string; owner: string | null; evidence: string | null; measured: boolean; reached: number | null; waiting: number | null; waitingMedianAge: number | null; stuck: number | null }[];
  handoffs: { from: string; to: string; label: string; skipped: string[]; started: number; finished: number; median: number | null; p90: number | null; within: Record<number, Within>; typical: Typical }[];
  stuck: { station: string; stationLabel: string; zip: string; crew: string | null; units: number; oldestDays: number }[];
  byZip: (Group & { zip: string })[]; byCrew: (Group & { crew: string | null })[];
  weeks: { week: string; started: number; finished: number }[];
  busiestWeek: { week: string | null; finished: number; shareOfAll: number | null };
  dataProblems: { outOfOrder: number; future: number };
};
