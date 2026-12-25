"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { cn } from "@/components/panelo-ui/lib/utils";
import type { Curve } from "@/lib/field-types";
import type { AustinMap as MapData } from "@/lib/map";
import type { Place } from "@/lib/zips";

const n = (v: number) => v.toLocaleString("en-US");
const pct = (v: number | null) => (v == null ? "not yet known" : `${Math.round(v * 100)}%`);
const longDate = (iso: string) => new Date(iso + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const zipFromPath = (path: string) => (path.match(/^\/(\d{5})\/?$/) || [])[1] ?? null;

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-20";
const quiet = cn("inline-flex min-h-11 items-center rounded-md px-2 text-small font-medium text-grey-20 hover:bg-white/10 hover:text-white", focus);

/** The front page: one loud answer, one input under it, and a map. The answer is the city's until a ZIP code is
    picked, then it is that ZIP code's. Each ZIP code has its own address (/78704), so a single finding can be linked. */
export function ZipExplorer({ city, zips, map, asOf, initial, first, unnamed }: { city: Place; zips: Place[]; map: MapData; asOf: string; initial: string | null; first: string; unnamed: number }) {
  const byZip = useMemo(() => new Map(zips.map((z) => [z.zip, z])), [zips]);
  const [zip, setZip] = useState<string | null>(initial);
  const [typed, setTyped] = useState(initial ?? first);
  const [problem, setProblem] = useState("");
  const [copied, setCopied] = useState(false);
  const answer = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  // The back and forward buttons move between places without reloading the page.
  useEffect(() => {
    const onPop = () => { const z = zipFromPath(window.location.pathname); setZip(z && byZip.has(z) ? z : null); if (z) setTyped(z); };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [byZip]);

  // After a pick, the answer sits above the map: bring it back into view and tell a screen reader where it is.
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    window.scrollTo({ top: 0 });
    answer.current?.focus({ preventScroll: true });
  }, [zip]);

  function go(next: string | null) {
    setProblem(""); setCopied(false);
    if (next !== zip) moved.current = true;
    setZip(next);
    if (next) setTyped(next);
    const path = next ? `/${next}` : "/";
    if (window.location.pathname !== path) window.history.pushState(null, "", path);
    document.title = next ? `${next}: how long a home battery install takes · megawatt.fun` : "megawatt.fun: how long a home battery install takes in your Austin ZIP code";
  }
  function lookUp(raw: string) {
    const z = raw.trim();
    if (!/^\d{5}$/.test(z)) return setProblem("Type a five-digit ZIP code, like 78704.");
    if (!byZip.has(z)) return setProblem(map.areas[z] ? `${z} has fewer than 15 installs on record, so it is not shown on its own.` : `${z} has no installs in these Austin records.`);
    go(z);
  }
  const random = () => { const others = zips.filter((z) => z.zip !== zip); go(others[Math.floor(Math.random() * others.length)].zip); };
  const copy = () => { navigator.clipboard?.writeText(window.location.origin + "/" + zip).then(() => setCopied(true), () => setProblem("The link could not be copied. It is in the address bar.")); };

  const here = zip ? byZip.get(zip) ?? null : null;

  const form = (
    <form onSubmit={(e) => { e.preventDefault(); lookUp(typed); }}>
      <label htmlFor="zip-field" className="mb-1.5 block text-label text-white">Austin ZIP code</label>
      {/* One white box holds the field and its button; on a phone they stack. */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:rounded-lg sm:bg-card sm:p-2">
        <input id="zip-field" value={typed} onChange={(e) => setTyped(e.target.value)} inputMode="numeric" autoComplete="postal-code" maxLength={5} list="zip-list" placeholder="78704" aria-describedby="zip-problem" aria-invalid={problem ? true : undefined}
          className="h-12 w-full min-w-0 shrink-0 rounded-md bg-card px-4 text-body text-foreground tabular-nums placeholder:text-grey-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-20 sm:w-auto sm:flex-1 sm:shrink sm:focus-visible:outline-green-90" />
        <datalist id="zip-list">{zips.map((z) => <option key={z.zip} value={z.zip} />)}</datalist>
        <button type="submit" className="h-12 shrink-0 rounded-md bg-primary px-5 text-body font-semibold text-primary-foreground hover:bg-green-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-20 sm:focus-visible:outline-green-90">Look up</button>
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-x-2">
        <p id="zip-problem" role="status" className={cn("text-small", problem ? "text-orange-40" : "text-grey-20")}>{problem || "Or pick a ZIP code on the map."}</p>
        <button type="button" onClick={random} className={cn(quiet, "ml-auto")}>Random</button>
      </div>
    </form>
  );

  const note = (
        <p className="mt-6 max-w-[32rem] border-t border-grey-80 pt-4 text-caption text-grey-40">
          Records as of {longDate(asOf)}, counted from the City of Austin's public permit records. Independent project by Adam Pang, not affiliated with or endorsed by Base Power or the City of Austin. <a className="underline underline-offset-2 hover:text-white" href="/how">How this works, and what it cannot tell you</a>.{!here && <> Photo: <a className="underline underline-offset-2 hover:text-white" href="https://unsplash.com/photos/j9_ZlyyKhx4" rel="noreferrer">Christopher Holmok, Unsplash</a>.</>}
        </p>
  );
  const mapBlock = (
    <>
        <AustinMap zips={zips} map={map} selected={zip} onPick={go} />
        <p className="mt-3 max-w-[32rem] text-caption text-grey-40">Brighter means more installs. Grey ZIP codes have fewer than 15{unnamed ? `, ${n(unnamed)} installs in all` : ""}, and are not shown on their own. Outlines: US Census Bureau.</p>
    </>
  );

  // One ZIP code: the answer beside the map.
  if (here) return (
    <div className="flex flex-1 flex-col bg-grey-100 text-white">
    <div className="mx-auto grid w-full max-w-[72rem] flex-1 gap-x-12 gap-y-8 px-4 pb-10 pt-10 sm:px-8 lg:grid-cols-[minmax(0,30rem)_minmax(0,1fr)] lg:items-start lg:pb-16 lg:pt-16">
      <div className="min-w-0">
          <section aria-labelledby="h-place">
            <div className="-mt-2 flex items-center justify-between gap-3">
              <button type="button" onClick={() => go(null)} className={cn(quiet, "-ml-2 gap-1")}>
                <svg viewBox="0 0 16 16" className="size-4" aria-hidden="true"><path d="M10 3 5 8l5 5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>All of Austin
              </button>
              <button type="button" onClick={copy} className={cn(quiet, "-mr-2")} aria-live="polite">{copied ? "Link copied" : "Copy link"}</button>
            </div>
            <p className="mt-3 text-h4 text-white">ZIP code {here.zip}, Austin</p>
            <h1 id="h-place" ref={answer} tabIndex={-1} className="mt-3 text-green-20 outline-none">
              {here.halfByDay != null ? (<><span className="text-figure tabular-nums">{here.halfByDay}</span> <span className="text-h4">days</span></>) : <span className="block text-h3">Too early to say</span>}
            </h1>
            <p className="mt-3 max-w-[32rem] text-body font-medium">
              {here.halfByDay != null
                ? `Half of the home battery installs here pass the city's final inspection within ${here.halfByDay} days of the permit application.`
                : `${n(here.finished)} of the ${n(here.units)} installs here have passed final inspection so far. The records are not yet enough to put a reliable day count on this ZIP code.`}
              {" "}<Compare here={here} city={city} />
            </p>
            <div className="mt-6 rounded-3xl bg-card p-5 text-foreground sm:p-6">
            <dl className="grid grid-cols-3 gap-3 border-b border-border pb-4">
              {[["Installs", n(here.units)], ["Passed inspection", n(here.finished)], ["Still waiting", n(here.waiting)]].map(([k, v]) => (
                <div key={k}><dt className="text-label text-muted-foreground">{k}</dt><dd className="mt-1 text-h4 text-brand tabular-nums">{v}</dd></div>
              ))}
            </dl>
            <FinishChart here={here} city={city} />
            <ul className="mt-5 divide-y divide-border border-y border-border text-small">
              <li className="py-2.5">Permit issued: {here.permitDay != null ? `half within ${here.permitDay} days of applying` : "too few to say"} (city: {city.permitDay} days).</li>
              <li className="py-2.5">Through final inspection within 60 days: {pct(here.share60)} (city: {pct(city.share60)}).</li>
              <li className="py-2.5">{here.stuck > 0 ? <>{n(here.stuck)} of the {n(here.waiting)} waiting have been open <span className="font-medium text-orange-90">more than 90 days</span>.</> : "None have been open more than 90 days."}</li>
            </ul>
            {here.units < 40 && <p className="mt-4 max-w-[32rem] text-small text-muted-foreground">{n(here.units)} installs is a small number. A few slow or quick ones move these figures a lot, so read them as a rough guide.</p>}
            </div>
            <div className="mt-8 max-w-[30rem]">{form}</div>
          </section>
        {note}
      </div>
      <div className="min-w-0 lg:sticky lg:top-[calc(var(--header-h)+2rem)]">{mapBlock}</div>
    </div>
    </div>
  );

  // Front door: a band of text over a house photo, then the map.
  // Photo by Christopher Holmok, Unsplash License, https://unsplash.com/photos/j9_ZlyyKhx4
  return (
    <div className="flex flex-1 flex-col bg-grey-100 text-white">
      <div className="relative isolate">
        <picture>
          <source media="(min-width: 640px)" srcSet="/hero-austin-1600.webp" />
          <img src="/hero-austin-800.webp" alt="" fetchPriority="high" decoding="async" className="absolute inset-0 -z-10 size-full object-cover" />
        </picture>
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-grey-100/70" />
        <div className="mx-auto w-full max-w-[72rem] px-4 pb-12 pt-10 sm:px-8 lg:pb-20 lg:pt-16">
          <section aria-labelledby="h-ask">
            <p className="mb-4 inline-block rounded-sm bg-white px-2 py-0.5 text-[12px] leading-[1.5] font-medium tracking-[.48px] text-grey-100 uppercase">Austin permit records</p>
            <h1 id="h-ask" ref={answer} tabIndex={-1} className="max-w-[16ch] text-[2.5rem] leading-[1.1] font-semibold text-balance text-white outline-none sm:text-[3rem]">How long does a home battery install take in your ZIP code?</h1>
            {city.halfByDay != null ? (
              <>
                <p className="mt-5 flex flex-wrap items-baseline gap-x-3 text-green-20">
                  <span className="text-figure tabular-nums">{city.halfByDay}</span>
                  <span className="text-h4">days, across Austin</span>
                </p>
                <p className="mt-3 max-w-[32rem] text-body font-medium">
                  Half of the {n(city.units)} Base Power installs in Austin pass the city's final inspection within {city.halfByDay} days of the permit application. {n(city.waiting)} are still waiting, {n(city.stuck)} of them for <span className="font-semibold text-orange-40">more than 90 days</span>.
                </p>
              </>
            ) : (
              <p className="mt-4 max-w-[32rem] text-body font-medium">{n(city.units)} Base Power installs are on record in Austin. It is too early to say how long half of them take to pass final inspection.</p>
            )}
            <div className="mt-7 max-w-[30rem]">{form}</div>
          </section>
        </div>
      </div>
      <div className="mx-auto grid w-full max-w-[72rem] gap-x-12 gap-y-2 px-4 pb-10 pt-8 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:items-center lg:pb-16 lg:pt-12">
        <div className="min-w-0">{mapBlock}</div>
        <div className="min-w-0">{note}</div>
      </div>
    </div>
  );
}

/** One clause of context: this place against the city. */
function Compare({ here, city }: { here: Place; city: Place }) {
  if (here.halfByDay == null || city.halfByDay == null) return <span className="text-grey-20">Across Austin the figure is {city.halfByDay ?? "not yet known"} days.</span>;
  const gap = here.halfByDay - city.halfByDay;
  return (
    <span className="text-grey-20">
      Across Austin it is {city.halfByDay} days.{" "}
      <strong className={cn("font-semibold", gap > 0 ? "text-orange-40" : "text-green-20")}>{gap === 0 ? "The same here." : `${Math.abs(gap)} days ${gap > 0 ? "slower" : "quicker"} here.`}</strong>
    </span>
  );
}

/** Share of installs through final inspection by each day since the permit application: this place against the city. */
function FinishChart({ here, city }: { here: Place; city: Place }) {
  const W = 380, H = 150, L = 34, R = 8, T = 8, B = 24, maxDay = 150;
  const x = (d: number) => L + (Math.min(d, maxDay) / maxDay) * (W - L - R), y = (s: number) => T + (1 - s) * (H - T - B);
  // A step line: the share holds until the next day on which an install finished, and stops where too few installs are left to follow.
  const line = (c: Curve, end: number) => {
    let d = `M${x(0)} ${y(0)}`;
    for (const [t, s] of c) { if (t > maxDay) break; d += `H${x(t).toFixed(1)}V${y(s).toFixed(1)}`; }
    return d + `H${x(Math.min(end, maxDay)).toFixed(1)}`;
  };
  if (!here.curve.length) return null;
  return (
    <figure className="mt-6">
      <figcaption className="text-label text-muted-foreground">Share through final inspection, by days since applying</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-2 block h-auto w-full" role="img" aria-label={`By day 60, ${pct(here.share60)} of installs in ${here.zip} had passed final inspection, against ${pct(city.share60)} across Austin.`}>
        {[0, 0.5, 1].map((s) => (
          <g key={s}>
            <line x1={L} x2={W - R} y1={y(s)} y2={y(s)} stroke="var(--bpc-color-grey-20)" strokeWidth="1" strokeDasharray={s === 0.5 ? "3 3" : undefined} />
            <text x={L - 6} y={y(s) + 3.5} textAnchor="end" className="fill-grey-80 text-[10px]">{s * 100}%</text>
          </g>
        ))}
        {[0, 30, 60, 90, 120, 150].map((d) => <text key={d} x={x(d)} y={H - 6} textAnchor={d === 0 ? "start" : d === 150 ? "end" : "middle"} className="fill-grey-80 text-[10px]">{d === 0 ? "day 0" : d}</text>)}
        <path d={line(city.curve, city.longestDays)} fill="none" stroke="var(--bpc-color-grey-60)" strokeWidth="1.5" />
        <path d={line(here.curve, here.longestDays)} fill="none" stroke="var(--bpc-color-green-90)" strokeWidth="2.25" strokeLinejoin="round" />
      </svg>
      <p className="mt-1 flex flex-wrap gap-x-4 text-caption text-muted-foreground">
        <span><span className="mr-1.5 inline-block h-[3px] w-4 bg-green-90 align-middle" />{here.zip}</span>
        <span><span className="mr-1.5 inline-block h-[2px] w-4 bg-grey-60 align-middle" />All of Austin</span>
        <span className="basis-full">Each line stops where fewer than 5 installs are still being followed.</span>
      </p>
    </figure>
  );
}

function AustinMap({ zips, map, selected, onPick }: { zips: Place[]; map: MapData; selected: string | null; onPick: (zip: string) => void }) {
  const byZip = new Map(zips.map((z) => [z.zip, z]));
  const top = Math.max(...zips.map((z) => z.units), 1);
  const fill = (u: number) => `color-mix(in srgb, var(--bpc-color-green-20) ${Math.round(18 + 82 * Math.sqrt(u / top))}%, var(--bpc-color-green-90))`;
  // Uncounted first, then counted, then the selected one, so the outline that matters sits on top.
  const order = Object.keys(map.areas).sort((a, b) => (a === selected ? 2 : byZip.has(a) ? 1 : 0) - (b === selected ? 2 : byZip.has(b) ? 1 : 0));
  return (
    <svg viewBox={`0 0 ${map.w} ${map.h}`} className="block max-h-[62svh] w-full lg:max-h-[calc(100svh-var(--header-h)-10rem)]" role="group" aria-label="Map of Austin by ZIP code. Pick a ZIP code to see its figures.">
      {order.map((zip) => {
        const z = byZip.get(zip), on = zip === selected;
        if (!z) return <path key={zip} d={map.areas[zip]} fill="var(--bpc-color-grey-80)" stroke="var(--bpc-color-grey-100)" strokeWidth="2" strokeLinejoin="round"><title>{`${zip}: fewer than 15 installs`}</title></path>;
        return (
          <path key={zip} d={map.areas[zip]} role="button" tabIndex={0} aria-label={`${zip}: ${z.units} installs`} aria-pressed={on}
            onClick={() => onPick(zip)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick(zip); } }}
            fill={on ? "var(--bpc-color-white)" : fill(z.units)} stroke={on ? "var(--bpc-color-white)" : "var(--bpc-color-grey-100)"} strokeWidth={on ? 5 : 2} strokeLinejoin="round"
            className="cursor-pointer outline-none hover:brightness-110 focus-visible:stroke-[var(--bpc-color-orange-60)] focus-visible:[stroke-width:6]">
            <title>{`${zip}: ${z.units} installs, ${z.waiting} still waiting`}</title>
          </path>
        );
      })}
      {zips.filter((z) => map.labels[z.zip]).map((z) => (
        <text key={z.zip} x={map.labels[z.zip][0]} y={map.labels[z.zip][1] + 7} textAnchor="middle" pointerEvents="none" fontSize="21" className={cn("font-semibold", z.zip === selected ? "fill-green-100" : z.units / top > 0.2 ? "fill-green-100" : "fill-white")}>{z.zip}</text>
      ))}
    </svg>
  );
}
