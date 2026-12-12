"use client";

import { useRef, useState } from "react";

import { Bars, DataTable, Note, Panel, PanelHead, Small } from "@/components/mw/ui";
import { cn } from "@/components/panelo-ui/lib/utils";
import { latestDate, parseCsv, run, STUCK_AFTER, WINDOWS } from "@/lib/field-core.mjs";
const longDate = (iso: string) => new Date(iso + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
import type { Definition, FieldResult } from "@/lib/field-types";
import type { AustinMap as MapData } from "@/lib/map";

/* The board an operator would look at: one number, the line of stations, the handoffs, the map and the stuck list.
   It is drawn on the server from public Austin records, so it reads with JavaScript off. With JavaScript on, a person
   can load their own file and every view is recomputed in the browser by the same engine. The file never leaves
   the page: nothing is uploaded. */

type Source = { kind: "public" | "sample" | "file"; label: string };

const n = (v: number) => v.toLocaleString("en-US");
const d = (v: number | null) => (v == null ? "none yet" : `${Number.isInteger(v) ? v : v.toFixed(1)} days`);
const pct = (v: number | null) => (v == null ? "not yet known" : `${Math.round(v * 100)}%`);
const shortDate = (iso: string) => new Date(iso + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

export function FieldBoard({ definition, initial, map, asOf }: { definition: Definition; initial: FieldResult; map: MapData; asOf: string }) {
  const [result, setResult] = useState(initial);
  const [source, setSource] = useState<Source>({ kind: "public", label: "Public Austin permit records" });
  const [errors, setErrors] = useState<string[]>([]);
  const file = useRef<HTMLInputElement>(null);

  function load(text: string, next: Source) {
    const parsed = parseCsv(text, definition);
    if (parsed.errors.length && !parsed.units.length) return setErrors(parsed.errors);
    try {
      // A loaded file is measured as of its own latest date, not the public records' day.
      const fileAsOf = latestDate(parsed.units) ?? asOf;
      setResult(run(definition, parsed.units, fileAsOf) as FieldResult);
      setSource({ ...next, label: `${next.label}, as of ${longDate(fileAsOf)}` });
      setErrors(parsed.errors);
    } catch (e) {
      setErrors([(e as Error).message]);
    }
  }
  const reset = () => { setResult(initial); setSource({ kind: "public", label: "Public Austin permit records" }); setErrors([]); if (file.current) file.current.value = ""; };

  const r = result, h = r.headline;
  const measured = r.stations.filter((s) => s.measured);
  const step = Math.max(1, Math.round(r.weeks.length / 7));

  return (
    <div className="space-y-4">
      {/* The file loader sits first, so it is clear which data every panel below is showing. */}
      <Panel className="p-5 sm:p-6" aria-labelledby="h-data">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <div className="min-w-0 flex-1">
            <h2 id="h-data" className="text-label text-muted-foreground">Showing</h2>
            <p className="mt-0.5 text-h4 text-brand" aria-live="polite">{source.label}</p>
          </div>
          <label className="inline-flex min-h-11 cursor-pointer items-center rounded-md bg-primary px-4 text-body font-medium text-primary-foreground hover:bg-green-5 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-green-90">
            Load your own file
            <input ref={file} type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) f.text().then((t) => load(t, { kind: "file", label: `Your file: ${f.name}` })); }} />
          </label>
          <button type="button" className="min-h-11 rounded-md bg-card px-4 text-body font-medium ring-1 ring-inset ring-border hover:bg-grey-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-90"
            onClick={() => fetch("/data/field/sample-units.csv").then((x) => x.text()).then((t) => load(t, { kind: "sample", label: "Made-up sample with crews (not real data)" }))}>
            Try the made-up sample
          </button>
          {source.kind !== "public" ? <button type="button" className="min-h-11 rounded-md px-3 text-body font-medium underline underline-offset-2 hover:bg-grey-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-90" onClick={reset}>Back to public data</button> : null}
        </div>
        {errors.length ? <ul className="mt-3 list-disc space-y-1 rounded-lg bg-orange-5 py-3 pl-8 pr-4 text-small text-orange-90" role="alert">{errors.map((e) => <li key={e}>{e}</li>)}</ul> : null}
        {source.kind === "sample" ? <Small className="mt-3">Every unit in this sample is invented. It is here to show the stations and the crew table that public records cannot fill.</Small> : null}
        {source.kind === "file" ? <Small className="mt-3">Your file was read in this browser and was not sent anywhere.</Small> : null}
      </Panel>

      {/* One big number, as on the factory dashboard. */}
      <Panel className="bg-green-90 p-5 text-white sm:p-8" aria-labelledby="h-big">
        <h2 id="h-big" className="text-label text-green-20">{h.label}</h2>
        {h.halfByDay != null ? (
          <>
            <p className="mt-2 flex flex-wrap items-baseline gap-x-3">
              <span className="text-figure text-green-20 tabular-nums">{h.halfByDay}</span>
              <span className="text-h4">days for half of all units</span>
            </p>
            <p className="mt-3 max-w-[42rem] text-small text-white/85">
              This counts the {n(r.inProgress)} units still in progress, not only the {n(h.finished)} that have finished.
              {h.medianDays != null && h.medianDays < h.halfByDay ? ` Looking at finished units alone would say ${d(h.medianDays)}, which is too low: the ones that finish first are the quick ones.` : ""}
              {h.shareBy[60] != null ? ` ${pct(h.shareBy[60])} are through within 60 days` : ""}{h.shareBy[90] != null ? ` and ${pct(h.shareBy[90])} within 90.` : h.shareBy[60] != null ? "." : ""}
            </p>
          </>
        ) : (
          <>
            <p className="mt-2 text-h3 text-green-20">Too early to say</p>
            <p className="mt-3 max-w-[42rem] text-small text-white/85">Fewer than half of these units have finished, or there are too few to estimate from. {n(h.finished)} have finished{h.medianDays != null ? `, in a median of ${d(h.medianDays)}` : ""}, and {n(r.inProgress)} are in progress.</p>
          </>
        )}
      </Panel>

      <Panel aria-labelledby="h-line">
        <PanelHead id="h-line" title="The line" sub={`${r.process.name}, version ${r.process.version}. A station is counted only when the data has a date for it.`} />
        <p className="flex flex-wrap gap-x-5 gap-y-1 px-5 pt-4 text-caption text-muted-foreground sm:px-6">
          <span className="inline-flex items-center gap-2"><Node measured />Measured from the data</span>
          <span className="inline-flex items-center gap-2"><Node />Assumed step, no date for it</span>
        </p>
        {/* The line runs top to bottom at every width, so a phone and a desktop read it the same way. */}
        <ol className="px-5 pb-2 pt-3 sm:px-6">
          {r.stations.map((s, i) => (
            <li key={s.id} className="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-x-4">
              <div className="flex flex-col items-center" aria-hidden="true">
                <span className={cn("w-px flex-none basis-4", i === 0 ? "bg-transparent" : "bg-grey-40")} />
                <Node measured={s.measured} />
                <span className={cn("w-px flex-1", i === r.stations.length - 1 ? "bg-transparent" : "bg-grey-40")} />
              </div>
              <div className={cn("grid gap-x-6 gap-y-2 py-3 md:grid-cols-[minmax(0,1fr)_auto] md:items-center", i > 0 && "border-t border-border")}>
                <div className="min-w-0">
                  <p className="text-caption text-muted-foreground">Station {i + 1}{s.owner ? ` · ${s.owner}` : ""}</p>
                  <p className={cn("text-body font-semibold", s.measured ? "text-brand" : "text-grey-80")}>{s.label}</p>
                  {s.measured ? null : <p className="text-caption text-muted-foreground">{source.kind === "public" ? "Assumed step. Public records have no date for it." : "No date for this step in the data shown."}</p>}
                </div>
                {s.measured ? (
                  <dl className="grid grid-cols-3 gap-x-4 text-caption text-muted-foreground md:w-[21rem]">
                    <div><dt>Reached</dt><dd className="text-h4 text-foreground tabular-nums">{n(s.reached ?? 0)}</dd></div>
                    <div><dt>Waiting here</dt><dd className="text-h4 text-foreground tabular-nums">{n(s.waiting ?? 0)}</dd></div>
                    <div><dt>Over {STUCK_AFTER} days</dt><dd className={`text-h4 tabular-nums ${(s.stuck ?? 0) > 0 ? "text-orange-90" : "text-foreground"}`}>{n(s.stuck ?? 0)}</dd></div>
                  </dl>
                ) : null}
              </div>
            </li>
          ))}
        </ol>
        {r.unmeasuredSteps.length ? <div className="px-5 pb-5 sm:px-6 sm:pb-6"><Small>{r.unmeasuredSteps.length} of {r.stations.length} stations are open and dashed because this data has no date for them.{source.kind === "public" ? " Those are my assumption of how the line runs, not Base's own steps." : ""} A unit "waiting" at a station has reached it and has no date yet for the next measured one, so the wait covers any dashed stations in between.</Small></div> : null}
      </Panel>

      <Panel aria-labelledby="h-hand">
        <PanelHead id="h-hand" title="Handoffs" sub="Days from one measured station to the next. These count units still waiting, so a handoff that few have finished is not made to look fast." />
        <div className="mt-4">
          <DataTable caption="Time between stations" head={["Handoff", "Finished so far", "Half are through in", ...WINDOWS.map((w) => `Within ${w} days`)]}
            rows={r.handoffs.map((x) => [<span key="l">{x.label}{x.skipped.length ? <span className="block text-caption font-normal text-muted-foreground">includes: {x.skipped.join(", ").toLowerCase()}</span> : null}</span>, `${n(x.finished)} of ${n(x.started)}`, x.typical.halfByDay == null ? "not yet known" : d(x.typical.halfByDay), ...WINDOWS.map((w) => pct(x.typical.shareBy[w]))])} />
        </div>
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel aria-labelledby="h-map">
          <PanelHead id="h-map" title="Where the units are" sub="Austin by ZIP code. Darker green means more units. An orange outline means some have waited over 90 days." />
          <div className="p-5 pt-3 sm:p-6 sm:pt-3"><ZipMap zips={r.byZip} map={map} /></div>
        </Panel>
        <Panel aria-labelledby="h-stuck">
          <PanelHead id="h-stuck" title="Look at these first" sub={`Units waiting over ${STUCK_AFTER} days at one station, grouped so no single home is pointed at.`} />
          <div className="mt-4">
            {r.stuck.length ? <DataTable caption="Stuck units" head={["ZIP", ...(r.byCrew.length ? ["Crew"] : []), "Waiting at", "Units", "Oldest"]}
              rows={r.stuck.slice(0, 12).map((s) => [s.zip === "other" ? "Other ZIPs" : s.zip, ...(r.byCrew.length ? [s.crew || "-"] : []), s.stationLabel, n(s.units), `${s.oldestDays} days`])} /> : <div className="px-5 pb-5 sm:px-6"><Note tone="green">Nothing has waited over {STUCK_AFTER} days.</Note></div>}
          </div>
          <div className="space-y-2 p-5 sm:px-6">
            {r.stuck.length > 12 ? <Small>{r.stuck.length - 12} more groups not shown.</Small> : null}
            {r.stuck.length && r.busiestWeek.shareOfAll != null && r.busiestWeek.shareOfAll >= 0.15 && r.busiestWeek.week ? <Small>Read this list with care. Records here close in bursts: the week of {shortDate(r.busiestWeek.week)} alone closed {n(r.busiestWeek.finished)} units, {Math.round(r.busiestWeek.shareOfAll * 100)}% of all that have finished. So some of these may be working batteries whose record has not been closed yet.</Small> : null}
          </div>
        </Panel>
      </div>

      {r.byCrew.length ? (
        <Panel aria-labelledby="h-crew">
          <PanelHead id="h-crew" title="By crew" sub="This table appears when the data has a crew column." />
          <div className="mt-4"><DataTable caption="Units by crew" head={["Crew", "Units", "Finished", "In progress", "Over 90 days", "Median, start to finish"]} rows={r.byCrew.map((c) => [c.crew ?? "-", n(c.units), n(c.finished), n(c.open), n(c.stuck), d(c.medianDays)])} /></div>
        </Panel>
      ) : null}

      <Panel aria-labelledby="h-week">
        <PanelHead id="h-week" title="Units finished each week" sub={`Units reaching the last measured station (${measured[measured.length - 1]?.label.toLowerCase()}). Weeks start on Monday.`} />
        <div className="p-5 pt-4 sm:p-6 sm:pt-4"><Bars items={r.weeks} value={(w) => w.finished} label={(w, i) => (i % step === 0 ? shortDate(w.week) : null)} title={(w) => `Week of ${shortDate(w.week)}: ${w.finished} finished, ${w.started} started`} /></div>
      </Panel>
    </div>
  );
}

/** A station on the line. Filled: the data has a date for it. Open and dashed: an assumed step. */
function Node({ measured = false }: { measured?: boolean }) {
  return <span aria-hidden="true" className={cn("block size-3.5 flex-none rounded-full", measured ? "bg-green-90" : "border-[1.5px] border-dashed border-grey-60 bg-card")} />;
}

/** Austin by ZIP code: Census outlines shaded by the number of units. One shape per ZIP code, no streets and no homes. */
function ZipMap({ zips, map }: { zips: FieldResult["byZip"]; map: MapData }) {
  const byZip = new Map(zips.map((z) => [z.zip, z]));
  const drawn = Object.keys(map.areas);
  if (!drawn.length || !zips.some((z) => map.areas[z.zip])) return <Small>This data has no ZIP codes that are on the Austin map.</Small>;
  const top = Math.max(...zips.filter((z) => map.areas[z.zip]).map((z) => z.units), 1);
  const fill = (u: number) => `color-mix(in srgb, var(--bpc-color-green-90) ${Math.round(12 + 78 * Math.sqrt(u / top))}%, var(--bpc-color-white))`;
  const other = byZip.get("other");
  // Counted ZIP codes are drawn last, so their outlines sit on top of the uncounted ones.
  const order = drawn.slice().sort((a, b) => (byZip.get(a)?.stuck ? 2 : byZip.has(a) ? 1 : 0) - (byZip.get(b)?.stuck ? 2 : byZip.has(b) ? 1 : 0));
  return (
    <div>
      <svg viewBox={`0 0 ${map.w} ${map.h}`} className="block h-auto w-full rounded-lg bg-grey-5" role="img" aria-label={`Map of Austin by ZIP code, shaded by number of units. ${zips.filter((z) => z.stuck > 0 && map.areas[z.zip]).length} ZIP codes have units waiting over 90 days.`}>
        {order.map((zip) => {
          const z = byZip.get(zip);
          return (
            <path key={zip} d={map.areas[zip]} fill={z ? fill(z.units) : "var(--bpc-color-grey-20)"} stroke={z && z.stuck > 0 ? "var(--bpc-color-orange-60)" : "var(--bpc-color-white)"} strokeWidth={z && z.stuck > 0 ? 4 : 2} strokeLinejoin="round">
              <title>{z ? `${zip}: ${z.units} units, ${z.open} in progress, ${z.stuck} over 90 days` : `${zip}: fewer than 15 units`}</title>
            </path>
          );
        })}
        {zips.filter((z) => map.labels[z.zip]).map((z) => (
          <text key={z.zip} x={map.labels[z.zip][0]} y={map.labels[z.zip][1]} textAnchor="middle" fontSize="20" className={cn("font-semibold", z.units / top > 0.3 ? "fill-white" : "fill-green-100")}>
            <tspan x={map.labels[z.zip][0]}>{z.zip}</tspan><tspan x={map.labels[z.zip][0]} dy="23" className="font-normal">{z.units}</tspan>
          </text>
        ))}
        <text x={map.w - 20} y={38} textAnchor="end" fontSize="22" className="fill-grey-80">north is up</text>
      </svg>
      <Small className="mt-2">Grey areas are ZIP codes with fewer than 15 units{other ? `, ${other.units.toLocaleString("en-US")} units in all` : ""}. Their counts are not shown. Outlines are from the US Census Bureau.</Small>
    </div>
  );
}
