import type { Metadata } from "next";

import { Page } from "@/components/mw/site";
import { Bars, DataTable, Note, Panel, PanelHead, Small, Split, Stat, StatRow } from "@/components/mw/ui";
import { count, days, loadPermits, longDate, MIN_ZIP, monthName, share, shortDate, whole } from "@/lib/permits";
import { loadField } from "@/lib/field";
import { AUTHOR, REPO } from "@/lib/site";

export const metadata: Metadata = {
  title: "Base Power's Austin permit clock",
  description: "How long the City of Austin takes to permit and inspect Base Power's home batteries, from the city's public permit records. Independent. Not affiliated with Base Power.",
  alternates: { canonical: "/permits" },
  robots: { index: false },
};

const AGE = ["var(--bpc-color-green-20)", "var(--bpc-color-green-60)", "var(--bpc-color-yellow-20)", "var(--bpc-color-orange-60)"]; // newest to oldest

export default function Permits() {
  const d = loadPermits(), b = d.base, o = d.open, p = d.peers;
  // The same wait, counting permits still open (see lib/field-core.mjs, timeToFinish). The plain median over finished permits is too low.
  const toFinal = loadField().result.handoffs.find((x) => x.to === "inspection")?.typical;
  const w45 = b.within["45"], w60 = b.within["60"], w90 = b.within["90"];
  const over90 = o.buckets.find((x) => x.label.startsWith("Over"))?.n ?? 0;
  const first = d.months[0], last = d.months[d.months.length - 1];
  const slow = d.months.reduce((a, m) => ((m.step1Median ?? 0) > (a.step1Median ?? 0) ? m : a), first);
  const step = Math.max(1, Math.round(d.weeks.length / 7));
  return (
    <Page current="/permits">
      <h1 className="text-display text-brand text-balance">Base Power's Austin permit clock.</h1>
      <p className="mt-4 max-w-[42rem] text-lede">
        Since July 2026 the City of Austin has issued {count(b.permits)} electrical permits to Base Power for home batteries. The city takes a median of {whole(b.step1.median)} days to issue one. After that, {share(w60)} pass final inspection within 60 days and {share(w90)} within 90.
      </p>
      <Small className="mt-3">
        Built by <a className="font-medium text-foreground underline underline-offset-2" href={AUTHOR.url}>{AUTHOR.name}</a> from the city's public permit records, as of {longDate(d.asOf)}. Independent. Not affiliated with or endorsed by Base Power or the City of Austin.
      </Small>

      <div className="mt-8 space-y-4">
        <StatRow>
          <Stat label="Permits issued" value={count(b.permits)} sub="since July 2026" />
          <Stat label="Application to permit" value={whole(b.step1.median)} unit="days" sub={`median; nine in ten within ${whole(b.step1.p90)}`} />
          <Stat label="Final within 60 days" value={share(w60)} sub={`of ${count(w60.eligible)} permits old enough to judge`} />
          <Stat label="Open now" value={count(o.total)} sub={`median age ${whole(o.medianAge)} days`} />
        </StatRow>
        <Note>A home battery needs a city electrical permit before it is installed and a final inspection after. These two waits sit inside every customer's onboarding, between signing up and a working battery.</Note>

        <Panel aria-labelledby="h-vol">
          <PanelHead id="h-vol" title="Permits issued each week" sub="Weeks start on Monday. The last week may be incomplete." />
          <div className="p-5 pt-4 sm:p-6 sm:pt-4">
            <Bars items={d.weeks} value={(w) => w.issued} label={(w, i) => (i % step === 0 ? shortDate(w.week) : null)} title={(w) => `Week of ${shortDate(w.week)}: ${w.issued} permits`} />
          </div>
        </Panel>

        <Panel aria-labelledby="h-s1">
          <PanelHead id="h-s1" title="Step 1: from application to permit" sub={`Days between the application date and the issue date on the city's record. Half of Base's permits were issued within ${whole(b.step1.median)} days and nine in ten within ${whole(b.step1.p90)}.`} />
          <div className="p-5 pt-4 sm:p-6 sm:pt-4">
            <Bars items={d.step1Histogram} value={(x) => x.n} color="var(--bpc-color-green-60)" label={(x) => (x.days % 5 === 0 ? `${x.days}${x.days === 40 ? "+" : ""}` : null)} title={(x) => `${x.days}${x.days === 40 ? " or more" : ""} days: ${x.n} permits`} />
            <Small className="mt-2">Number of permits by days waited. The last bar is 40 days or more.</Small>
          </div>
          <DataTable caption="Permit waits by month issued" head={["Month issued", "Permits", "Median wait", "Nine in ten within", "Final in 45 days", "Final in 60 days"]}
            rows={d.months.map((m) => [monthName(m.month), count(m.issued), days(m.step1Median), days(m.step1P90), share(m.within45), share(m.within60)])} />
          <div className="p-5 sm:p-6">
            <Note tone="blue">The wait has held steady while volume grew: the median was {whole(first.step1Median)} days in {monthName(first.month)} ({count(first.issued)} permits) and {whole(last.step1Median)} days in {monthName(last.month)} ({count(last.issued)} permits). The slowest month was {monthName(slow.month)} at {whole(slow.step1Median)} days.</Note>
          </div>
        </Panel>

        <Panel aria-labelledby="h-s2">
          <PanelHead id="h-s2" title="Step 2: from permit to final inspection" sub={`This wait covers the install and the city's inspection. Of permits old enough to judge, ${share(w45)} were final within 45 days and ${share(w60)} within 60. Among the ${count(b.step2Finished.n)} that have finished, the median was ${whole(b.step2Finished.median)} days.${toFinal?.halfByDay != null ? ` That is too low as a forecast, because the quick ones finish first: counting the permits still open, half are through in ${toFinal.halfByDay} days.` : ""}`} />
          <div className="space-y-5 p-5 sm:p-6">
            <div>
              <p className="mb-3 text-small font-semibold">Open permits by days since issue</p>
              <Split parts={o.buckets.map((x, i) => ({ label: x.label, n: x.n, color: AGE[i] }))} />
            </div>
            <Note tone="orange">{count(o.total)} permits are open. {over90} of them were issued more than 90 days ago and have no final inspection on record. Those are the ones worth a look first.</Note>
            <Small>A permit counts as open when the city lists it as Active: issued, with no final inspection recorded. Each share counts only permits issued at least that many days ago, so a new permit is never scored as late.</Small>
          </div>
        </Panel>

        <Panel aria-labelledby="h-zip">
          <PanelHead id="h-zip" title="By ZIP code" sub={`ZIP codes with at least ${MIN_ZIP} Base permits.`} />
          <div className="mt-4">
            <DataTable caption="Permits by ZIP code" head={["ZIP", "Permits", "Median wait for permit", "Final in 45 days", "Open now"]}
              rows={d.zips.map((z) => [z.zip, count(z.permits), days(z.step1Median), share(z.within45), count(z.open)])} />
          </div>
        </Panel>

        <Panel aria-labelledby="h-peer">
          <PanelHead id="h-peer" title="Base and other installers at the same permit office" />
          <div className="mt-4">
            <DataTable caption="Base Power compared with other installers" head={["Installer", "Permits", "Median wait for permit", "Nine in ten within", "Final in 60 days"]}
              rows={[["Base Power", count(b.permits), days(b.step1.median), days(b.step1.p90), share(w60)], [`${p.installers} other installers`, count(p.permits), days(p.step1.median), days(p.step1.p90), share(p.within["60"])]]} />
          </div>
          <div className="p-5 sm:p-6">
            <Small>Other installers: residential permits in the same work class whose description mentions a battery, issued in 2026. Many are solar with a battery, so the jobs are not identical. The largest are {p.largest.map((x) => `${x.name} (${x.permits})`).join(", ") || "none in this period"}.</Small>
          </div>
        </Panel>

        <Panel className="p-5 sm:p-6" aria-labelledby="h-not">
          <h2 id="h-not" className="text-h4 text-brand">What this does not show</h2>
          <ul className="mt-3 max-w-[42rem] list-disc space-y-2 pl-5 text-small">
            <li><strong className="font-semibold">The customer's side of onboarding.</strong> The time from sign-up to the permit application, and the back-and-forth with the homeowner, are not in public records.</li>
            <li><strong className="font-semibold">Applications still waiting.</strong> The city publishes a permit once it is issued. Applications in review are not in the data, so the true queue is longer than what is shown.</li>
            <li><strong className="font-semibold">The utility's step.</strong> A final city inspection is not Austin Energy's permission to operate.</li>
            <li><strong className="font-semibold">Why a permit is open.</strong> An open permit may be waiting on the install, the inspection, a correction, or a record that was never closed.</li>
            <li><strong className="font-semibold">Other cities.</strong> This is Austin only. Dallas publishes issue dates without the other two, and I found no open permit feed for Houston or San Antonio.</li>
            <li><strong className="font-semibold">Who is Base.</strong> Permits are matched on the contractor name "Base Power". {d.baseEarlier} earlier permits under that name, issued before July 2026, are left out.</li>
          </ul>
        </Panel>

        <Panel className="p-5 sm:p-6" aria-labelledby="h-next">
          <h2 id="h-next" className="text-h4 text-brand">Three things I would check with Base's own data</h2>
          <ol className="mt-3 max-w-[42rem] list-decimal space-y-2 pl-5 text-small">
            <li>What separates the permits that reach final inspection in 30 days from the ones still open at 90: the crew, the inspector, the home, or a correction.</li>
            <li>How many days pass between a customer signing and the permit application, and which missing item causes most of the back-and-forth.</li>
            <li>Whether the same two clocks can be read for each city before Base enters it, from other installers' permits.</li>
          </ol>
        </Panel>

        <Small>
          Every figure is computed from the city's open data by <code className="rounded bg-muted px-1 py-0.5 text-[12px]">scripts/permit-clock.py</code> in the <a className="underline underline-offset-2" href={REPO}>public repo</a>. No street address or permit number is published here. Source: <a className="underline underline-offset-2" href={d.source.url}>{d.source.title}</a>. {d.source.filter}. Read {longDate(d.built)}; latest record {longDate(d.asOf)}.
        </Small>
      </div>
    </Page>
  );
}
