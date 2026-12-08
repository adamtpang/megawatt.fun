"use client";

import { useEffect, useMemo, useState } from "react";

import { cn } from "@/components/panelo-ui/lib/utils";
import type { Curve } from "@/lib/field-types";
import type { Place } from "@/lib/zips";

type Shapes = Record<string, [number, number][][]>;
type Points = Record<string, [number, number]>;

const n = (v: number) => v.toLocaleString("en-US");
const pct = (v: number | null) => (v == null ? "not yet known" : `${Math.round(v * 100)}%`);
const longDate = (iso: string) => new Date(iso + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const zipFromPath = (path: string) => (path.match(/^\/(\d{5})\/?$/) || [])[1] ?? null;

/** The front page: a question, one input, a map, and one card with the answer for the place you picked.
    Each ZIP code has its own address (/78704), so a single finding can be linked. */
export function ZipExplorer({ city, zips, shapes, points, asOf, initial, first, unnamed }: { city: Place; zips: Place[]; shapes: Shapes; points: Points; asOf: string; initial: string | null; first: string; unnamed: number }) {
  const byZip = useMemo(() => new Map(zips.map((z) => [z.zip, z])), [zips]);
  const [zip, setZip] = useState<string | null>(initial);
  const [typed, setTyped] = useState(initial ?? first);
  const [problem, setProblem] = useState("");
  const [copied, setCopied] = useState(false);

  // The back and forward buttons move between places without reloading the page.
  useEffect(() => {
    const onPop = () => { const z = zipFromPath(window.location.pathname); setZip(z && byZip.has(z) ? z : null); if (z) setTyped(z); };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [byZip]);

  function go(next: string | null) {
    setProblem(""); setCopied(false); setZip(next);
    if (next) setTyped(next);
    const path = next ? `/${next}` : "/";
    if (window.location.pathname !== path) window.history.pushState(null, "", path);
    document.title = next ? `${next}: how long a home battery install takes · megawatt.fun` : "megawatt.fun: how long a home battery install takes in your Austin ZIP code";
  }
  function lookUp(raw: string) {
    const z = raw.trim();
    if (!/^\d{5}$/.test(z)) return setProblem("Type a five-digit ZIP code, like 78704.");
    if (!byZip.has(z)) return setProblem(shapes[z] ? `${z} has fewer than 15 installs on record, so it is not shown on its own.` : `${z} has no installs in these Austin records.`);
    go(z);
  }
  const random = () => { const others = zips.filter((z) => z.zip !== zip); go(others[Math.floor(Math.random() * others.length)].zip); };
  const copy = () => { navigator.clipboard?.writeText(window.location.origin + "/" + zip).then(() => setCopied(true), () => setProblem("The link could not be copied. It is in the address bar.")); };

  const here = zip ? byZip.get(zip) ?? null : null;

  const form = (
    <form className="flex flex-wrap items-start gap-2" onSubmit={(e) => { e.preventDefault(); lookUp(typed); }}>
      <label className="min-w-0 flex-1">
        <span className="sr-only">Austin ZIP code</span>
        <input value={typed} onChange={(e) => setTyped(e.target.value)} inputMode="numeric" autoComplete="postal-code" maxLength={5} list="zip-list" placeholder="ZIP code" aria-describedby={problem ? "zip-problem" : undefined} aria-invalid={problem ? true : undefined}
          className="h-12 w-full min-w-[9rem] rounded-md bg-card px-4 text-body tabular-nums ring-1 ring-inset ring-border placeholder:text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-90" />
      </label>
      <datalist id="zip-list">{zips.map((z) => <option key={z.zip} value={z.zip} />)}</datalist>
      <button type="submit" className="h-12 rounded-md bg-primary px-5 text-body font-medium text-primary-foreground hover:bg-green-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-90">Look up</button>
      <button type="button" onClick={random} className="h-12 rounded-md bg-card px-4 text-body font-medium ring-1 ring-inset ring-border hover:bg-grey-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-90">Random</button>
      <p id="zip-problem" role="status" className={cn("w-full text-small", problem ? "text-orange-90" : "text-muted-foreground")}>{problem || "Or pick a ZIP code on the map."}</p>
    </form>
  );

  return (
    <div className="mx-auto grid w-full max-w-[72rem] flex-1 gap-x-10 gap-y-6 px-4 pb-8 pt-6 sm:px-8 lg:min-h-[calc(100svh-var(--header-h)-9rem)] lg:grid-cols-[27rem_minmax(0,1fr)] lg:items-center lg:pt-8">
      <div className={cn("min-w-0", here && "order-2 lg:order-none")}>
        {here ? (
          <section aria-labelledby="h-place" className="rounded-xl bg-card p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <button type="button" onClick={() => go(null)} className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-md px-2 text-small font-medium text-muted-foreground hover:bg-grey-5 hover:text-foreground focus-visible:outline-2 focus-visible:outline-green-90">
                <svg viewBox="0 0 16 16" className="size-4" aria-hidden="true"><path d="M10 3 5 8l5 5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>All of Austin
              </button>
              <button type="button" onClick={copy} className="inline-flex min-h-11 items-center rounded-md px-2 text-small font-medium text-muted-foreground hover:bg-grey-5 hover:text-foreground focus-visible:outline-2 focus-visible:outline-green-90" aria-live="polite">{copied ? "Link copied" : "Copy link"}</button>
            </div>
            <p className="mt-2 text-label text-muted-foreground">ZIP code {here.zip}, Austin</p>
            <h1 id="h-place" className="mt-1 text-brand">
              {here.halfByDay != null ? (<><span className="text-display tabular-nums">{here.halfByDay}</span> <span className="text-h4">days</span></>) : <span className="text-h4">Too early to say</span>}
            </h1>
            <p className="mt-2 text-small">
              {here.halfByDay != null
                ? `Half of the home battery installs here pass the city's final inspection within ${here.halfByDay} days of the permit application.`
                : `${n(here.finished)} of the ${n(here.units)} installs here have passed final inspection so far. The records are not yet enough to put a reliable day count on this ZIP code.`}
            </p>
            <Compare here={here} city={city} />
            <dl className="mt-5 grid grid-cols-3 gap-3 border-y border-border py-4">
              {[["Installs", n(here.units)], ["Passed inspection", n(here.finished)], ["Still waiting", n(here.waiting)]].map(([k, v]) => (
                <div key={k}><dt className="text-label text-muted-foreground">{k}</dt><dd className="mt-1 text-[1.5rem] leading-7 font-semibold text-brand tabular-nums">{v}</dd></div>
              ))}
            </dl>
            <FinishChart here={here} city={city} />
            <ul className="mt-4 space-y-1.5 text-small">
              <li>Permit issued: {here.permitDay != null ? `half within ${here.permitDay} days of applying` : "too few to say"} (city: {city.permitDay} days).</li>
              <li>Through final inspection within 60 days: {pct(here.share60)} (city: {pct(city.share60)}).</li>
              <li>{here.stuck > 0 ? `${n(here.stuck)} of the ${n(here.waiting)} waiting have been open more than 90 days.` : "None have been open more than 90 days."}</li>
            </ul>
            {here.units < 40 && <p className="mt-4 rounded-lg bg-grey-5 px-4 py-3 text-small">{n(here.units)} installs is a small number. A few slow or quick ones move these figures a lot, so read them as a rough guide.</p>}
            <div className="mt-5">{form}</div>
          </section>
        ) : (
          <section aria-labelledby="h-ask">
            <h1 id="h-ask" className="text-display text-brand text-balance">How long does a home battery install take in your ZIP code?</h1>
            <p className="mt-4 max-w-[30rem] text-[1.125rem] leading-[1.5]">From permit application to a passed final inspection, for {n(city.units)} Base Power installs in Austin. Counted from the city's public permit records.</p>
            <div className="mt-6 max-w-[30rem]">{form}</div>
            <p className="mt-5 max-w-[30rem] text-small text-muted-foreground">
              Across Austin, half pass final inspection within <strong className="font-semibold text-foreground">{city.halfByDay} days</strong>. {n(city.waiting)} are still waiting, {n(city.stuck)} of them for more than 90 days.
            </p>
          </section>
        )}
        <p className="mt-5 max-w-[30rem] text-caption text-muted-foreground">
          Records as of {longDate(asOf)}. Independent project by Adam Pang, not affiliated with or endorsed by Base Power or the City of Austin. <a className="underline underline-offset-2 hover:text-foreground" href="/how">How this works, and what it cannot tell you</a>.
        </p>
      </div>

      <div className={cn("min-w-0", here && "order-1 lg:order-none")}>
        <AustinMap zips={zips} shapes={shapes} points={points} selected={zip} onPick={go} compact={!!here} />
        <p className="mt-2 text-caption text-muted-foreground">Darker means more installs. Grey ZIP codes have fewer than 15{unnamed ? `, ${n(unnamed)} installs in all` : ""}, and are not shown on their own. Outlines: US Census Bureau.</p>
      </div>
    </div>
  );
}

function Compare({ here, city }: { here: Place; city: Place }) {
  if (here.halfByDay == null || city.halfByDay == null) return <p className="mt-2 text-small text-muted-foreground">Across Austin the figure is {city.halfByDay ?? "not yet known"} days.</p>;
  const gap = here.halfByDay - city.halfByDay;
  return (
    <p className="mt-2 text-small text-muted-foreground">
      Across Austin it is {city.halfByDay} days.{" "}
      <strong className={cn("font-semibold", gap > 0 ? "text-orange-90" : "text-green-90")}>{gap === 0 ? "The same here." : `${Math.abs(gap)} days ${gap > 0 ? "slower" : "quicker"} here.`}</strong>
    </p>
  );
}

/** Share of installs through final inspection by each day since the permit application: this place against the city. */
function FinishChart({ here, city }: { here: Place; city: Place }) {
  const W = 380, H = 150, L = 34, R = 8, T = 8, B = 24, maxDay = 150;
  const x = (d: number) => L + (Math.min(d, maxDay) / maxDay) * (W - L - R), y = (s: number) => T + (1 - s) * (H - T - B);
  // A step line: the share holds until the next day on which an install finished, and stops where too few installs are left to follow.
  const line = (c: Curve, end: number) => {
    let d = `M${x(0)} ${y(0)}`, last = 0;
    for (const [t, s] of c) { if (t > maxDay) break; d += `H${x(t).toFixed(1)}V${y(s).toFixed(1)}`; last = s; }
    return d + `H${x(Math.min(end, maxDay)).toFixed(1)}` + (last ? "" : "");
  };
  if (!here.curve.length) return null;
  return (
    <figure className="mt-5">
      <figcaption className="text-label text-muted-foreground">Share through final inspection, by days since applying</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} className="mt-2 block h-auto w-full" role="img" aria-label={`By day 60, ${pct(here.share60)} of installs in ${here.zip} had passed final inspection, against ${pct(city.share60)} across Austin.`}>
        {[0, 0.5, 1].map((s) => (
          <g key={s}>
            <line x1={L} x2={W - R} y1={y(s)} y2={y(s)} stroke="var(--bpc-color-grey-20)" strokeWidth="1" strokeDasharray={s === 0.5 ? "3 3" : undefined} />
            <text x={L - 6} y={y(s) + 3.5} textAnchor="end" className="fill-grey-60 text-[10px]">{s * 100}%</text>
          </g>
        ))}
        {[0, 30, 60, 90, 120, 150].map((d) => <text key={d} x={x(d)} y={H - 6} textAnchor={d === 0 ? "start" : d === 150 ? "end" : "middle"} className="fill-grey-60 text-[10px]">{d === 0 ? "day 0" : d}</text>)}
        <path d={line(city.curve, city.longestDays)} fill="none" stroke="var(--bpc-color-grey-40)" strokeWidth="1.5" />
        <path d={line(here.curve, here.longestDays)} fill="none" stroke="var(--bpc-color-green-90)" strokeWidth="2.25" strokeLinejoin="round" />
      </svg>
      <p className="mt-1 flex flex-wrap gap-x-4 text-caption text-muted-foreground">
        <span><span className="mr-1.5 inline-block h-[3px] w-4 rounded-full bg-green-90 align-middle" />{here.zip}</span>
        <span><span className="mr-1.5 inline-block h-[2px] w-4 rounded-full bg-grey-40 align-middle" />All of Austin</span>
        <span className="basis-full">Each line stops where fewer than 5 installs are still being followed.</span>
      </p>
    </figure>
  );
}

function AustinMap({ zips, shapes, points, selected, onPick, compact }: { zips: Place[]; shapes: Shapes; points: Points; selected: string | null; onPick: (zip: string) => void; compact: boolean }) {
  const byZip = new Map(zips.map((z) => [z.zip, z]));
  const drawn = Object.keys(shapes);
  const all = drawn.flatMap((z) => shapes[z].flat());
  const lons = all.map((p) => p[0]), lats = all.map((p) => p[1]);
  const W = 560, H = 520, pad = 8, midLat = (Math.min(...lats) + Math.max(...lats)) / 2, midLon = (Math.min(...lons) + Math.max(...lons)) / 2, k = Math.cos((midLat * Math.PI) / 180);
  const s = Math.min((W - pad * 2) / ((Math.max(...lons) - Math.min(...lons)) * k), (H - pad * 2) / (Math.max(...lats) - Math.min(...lats)));
  const x = (lon: number) => W / 2 + (lon - midLon) * k * s, y = (lat: number) => H / 2 - (lat - midLat) * s;
  const top = Math.max(...zips.map((z) => z.units), 1);
  const fill = (u: number) => `color-mix(in srgb, var(--bpc-color-green-90) ${Math.round(14 + 76 * Math.sqrt(u / top))}%, var(--bpc-color-white))`;
  const path = (rings: [number, number][][]) => rings.map((ring) => "M" + ring.map((p) => `${x(p[0]).toFixed(1)} ${y(p[1]).toFixed(1)}`).join("L") + "Z").join("");
  // Uncounted first, then counted, then the selected one, so the outline that matters sits on top.
  const order = drawn.slice().sort((a, b) => (a === selected ? 2 : byZip.has(a) ? 1 : 0) - (b === selected ? 2 : byZip.has(b) ? 1 : 0));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={cn("block w-full", compact ? "max-h-[42svh] lg:max-h-[calc(100svh-var(--header-h)-11rem)]" : "max-h-[60svh] lg:max-h-[calc(100svh-var(--header-h)-11rem)]")} role="group" aria-label="Map of Austin by ZIP code. Pick a ZIP code to see its figures.">
      {order.map((zip) => {
        const z = byZip.get(zip), on = zip === selected;
        if (!z) return <path key={zip} d={path(shapes[zip])} fill="var(--bpc-color-grey-20)" stroke="var(--bpc-color-grey-5)" strokeWidth="1" strokeLinejoin="round"><title>{`${zip}: fewer than 15 installs`}</title></path>;
        return (
          <path key={zip} d={path(shapes[zip])} role="button" tabIndex={0} aria-label={`${zip}: ${z.units} installs`} aria-pressed={on}
            onClick={() => onPick(zip)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick(zip); } }}
            fill={on ? "var(--bpc-color-green-20)" : fill(z.units)} stroke={on ? "var(--bpc-color-green-100)" : "var(--bpc-color-grey-5)"} strokeWidth={on ? 2.5 : 1} strokeLinejoin="round"
            className="cursor-pointer outline-none hover:brightness-110 focus-visible:stroke-[var(--bpc-color-orange-60)] focus-visible:[stroke-width:3]">
            <title>{`${zip}: ${z.units} installs, ${z.waiting} still waiting`}</title>
          </path>
        );
      })}
      {zips.filter((z) => points[z.zip]).map((z) => (
        <text key={z.zip} x={x(points[z.zip][1])} y={y(points[z.zip][0]) + 3.5} textAnchor="middle" pointerEvents="none" className={cn("text-[10.5px] font-semibold", z.zip === selected ? "fill-green-100" : z.units / top > 0.28 ? "fill-white" : "fill-green-100")}>{z.zip}</text>
      ))}
    </svg>
  );
}
