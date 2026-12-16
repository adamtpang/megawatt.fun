import type { Metadata } from "next";

import { Page } from "@/components/mw/site";
import { Small } from "@/components/mw/ui";
import { count, loadPermits, longDate, whole } from "@/lib/permits";
import { AUTHOR, OG_IMAGE } from "@/lib/site";

export const metadata: Metadata = {
  alternates: { canonical: "/five" },
  openGraph: { title: "megawatt.fun: five things that slow down a home battery company", url: "/five", siteName: "megawatt.fun", type: "website", images: [OG_IMAGE] },
};

const CHAIN = [
  ["Five frictions", "where to go, who to convince, parts, money, onboarding"],
  ["Batteries installed sooner", "each day removed is a battery working a day earlier"],
  ["A grid that delivers more", "stored at midday, used at the evening peak"],
  ["Up the scale", "more energy for every person"],
];

export default function FiveTools() {
  const p = loadPermits();
  const w60 = Math.round((p.base.within["60"].share ?? 0) * 100);
  const tools = [
    { href: "/markets", title: "Markets: where to launch next",
      today: "Each new state costs a launch, and choosing the order means weighing prices, rules and outage risk state by state.",
      tool: "Every state is scored on one public-data scale. At equal weights the strongest outside Base's public footprint are Michigan, California and Maryland.",
      why: "Batteries go first where the grid needs them most. Data as of 29 Oct 2026." },
    { href: "/utilities", title: "Utilities: the case to a utility",
      today: "Where homes cannot choose their power supplier, the only way in is a program with the utility, and each pitch starts from a blank page.",
      tool: "Pick any of 897 US utilities with at least 10,000 homes. One page shows what to offer it, how big, and what to ask, from its own filed numbers.",
      why: "It reaches the homes a retail offer cannot. From EIA-861 2025." },
    { href: "/supplychain", title: "Supply chain: what could stop the next install",
      today: "One short part holds up a whole battery, and a shortage is often found when the part fails to arrive.",
      tool: "Upload a parts list and see which part runs out first, and by how many days. Below it, eight battery parts are watched for lead time, price and 2026 US rules.",
      why: "The factory keeps shipping. Opens on example data; the eight parts are as of 4 Nov 2026." },
    { href: "/financing", title: "Financing: how much a lender would lend",
      today: "Batteries are paid for with debt, so growth is capped by how much a lender will advance against each one.",
      tool: "See the loan one battery can carry, what sets the limit, and how much depends on trading well. Start from typical US costs or from Base's published figures, then change any number.",
      why: "Debt is what turns thousands of batteries into millions. Public figures only, not Base's books." },
    { href: "/", title: "Onboarding: from signing up to a working battery",
      today: "Between a customer signing and a working battery sit a city permit, an install and an inspection, with back-and-forth at each step.",
      tool: `A clock built from Austin's public permit records: ${count(p.base.permits)} Base Power permits since July, a median of ${whole(p.base.step1.median)} days to get one, and ${w60}% through final inspection within 60 days.`,
      why: `Each day removed is a battery working a day sooner. Records as of ${longDate(p.asOf)}.` },
  ];
  return (
    <Page current="/five">
      <h1 className="max-w-[22ch] text-display text-brand text-balance">Five things that slow down a home battery company.</h1>
      <div className="mt-5 max-w-[42rem] space-y-3 text-lede">
        <p>A civilization advances by using more energy. Humanity sits at about 0.73 on the Kardashev scale, and the grid is one of the things holding it there: it is built for its busiest hour and sits part idle the rest. A battery on a home lets the same wires deliver more.</p>
        <p>So every home battery installed sooner is a small step up. Base Power is installing them fast, and five things slow that down. I built a working tool for each one, from public data.</p>
      </div>
      <Small className="mt-4">
        Built by <a className="font-medium text-foreground underline underline-offset-2 hover:text-brand" href={AUTHOR.url}>{AUTHOR.name}</a>. Independent project. Not affiliated with or endorsed by Base Power. These are proofs of concept: Base has data I do not. <a className="underline underline-offset-2" href="/roadmap">How the 0.73 is worked out</a>.
      </Small>

      {/* An index, not a dashboard: one ruled row per tool, the whole row is the link. */}
      <ol className="mt-10 border-t border-border">
        {tools.map((t, i) => (
          <li key={t.href} className="border-b border-border">
            <a href={t.href} className="group -mx-3 grid gap-x-8 gap-y-2 rounded-lg px-3 py-5 hover:bg-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-90 md:grid-cols-[minmax(0,19rem)_minmax(0,1fr)]">
              <div className="flex items-baseline gap-3">
                <span className="text-small text-muted-foreground tabular-nums">{i + 1}</span>
                <h2 className="text-h4 text-brand underline-offset-4 group-hover:underline">{t.title}</h2>
              </div>
              <div className="max-w-[40rem] space-y-2 pl-6 text-small md:pl-0">
                <p className="text-muted-foreground"><span className="font-medium text-foreground">Today.</span> {t.today}</p>
                <p className="text-foreground"><span className="font-medium text-brand">With this tool.</span> {t.tool}</p>
                <p className="text-caption text-muted-foreground">Why it matters for the climb: {t.why}</p>
              </div>
            </a>
          </li>
        ))}
      </ol>

      <section className="mt-10 grid gap-x-8 gap-y-3 md:grid-cols-[minmax(0,19rem)_minmax(0,1fr)]" aria-labelledby="h-chain">
        <h2 id="h-chain" className="text-h4 text-brand">How the five tools connect to the climb</h2>
        <ol aria-label="How the five tools connect to the climb" className="max-w-[40rem] divide-y divide-border border-y border-border text-small">
          {CHAIN.map(([t, s], i) => (
            <li key={t} className="grid grid-cols-[3.5rem_minmax(0,1fr)] gap-x-3 py-2.5">
              <span className="text-caption leading-[21px] text-muted-foreground tabular-nums">{i + 1} of 4</span>
              <span><span className="font-medium text-foreground">{t}</span><span className="block text-muted-foreground">{s}</span></span>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-10 grid gap-x-8 gap-y-3 md:grid-cols-[minmax(0,19rem)_minmax(0,1fr)]" aria-labelledby="h-next">
        <h2 id="h-next" className="text-h4 text-brand">Three things I would test on day one with Base's data</h2>
        <ol className="max-w-[40rem] list-decimal space-y-1.5 pl-5 text-small">
          <li>Which missing item causes most of the back-and-forth between a customer signing and the permit application.</li>
          <li>What separates the permits that reach final inspection in 30 days from the ones still open at 90.</li>
          <li>Where on the grid one more battery is worth the most, down to the feeder.</li>
        </ol>
      </section>

      <Small className="mt-10">Every figure is public data or a labelled estimate, with its source on the tool's page. Base's numbers are Base's claims and are labelled that way.</Small>
    </Page>
  );
}
