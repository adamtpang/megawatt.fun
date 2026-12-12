import type { Metadata } from "next";

import { FieldBoard } from "@/components/mw/field-board";
import { Page } from "@/components/mw/site";
import { Note, Panel, PanelHead, Small } from "@/components/mw/ui";
import { fingerprint } from "@/lib/field-core.mjs";
import { loadField } from "@/lib/field";
import type { FieldResult } from "@/lib/field-types";
import { drawMap } from "@/lib/map";
import { longDate } from "@/lib/permits";
import { AUTHOR, FACTORY_POST, OG_IMAGE, REPO } from "@/lib/site";

const TITLE = "How this works: every install, tracked like a unit on a factory line · megawatt.fun";
export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: "Base Power's factory software tracks every battery through every station. This does the same for the field: every Austin install from permit application to final inspection, from public records, with a file format for plugging in real data. Independent. Built by Adam Pang.",
  alternates: { canonical: "/how" },
  openGraph: { title: TITLE, url: "/how", siteName: "megawatt.fun", type: "website", images: [OG_IMAGE] },
};

const code = "overflow-x-auto rounded-lg bg-grey-100 p-4 text-[12.5px] leading-[1.55] text-grey-20";

export default function How() {
  const { definition, definitionText, draft, draftText, table, result } = loadField();
  // The board draws no curves, so the long lists of curve points are not sent to the browser with it.
  const lean: FieldResult = { ...result, headline: { ...result.headline, curve: [] }, handoffs: result.handoffs.map((x) => ({ ...x, typical: { ...x.typical, curve: [] } })) };
  const map = drawMap(table.zipShapes, table.zipPoints);
  return (
    <Page current="/how">
      <p className="mb-3 text-small"><a className="font-medium text-muted-foreground underline underline-offset-2 hover:text-foreground" href="/">Back to the ZIP code map</a></p>
      <h1 className="max-w-[24ch] text-display text-brand text-balance">Every install, tracked like a unit on a factory line.</h1>
      <div className="mt-5 max-w-[42rem] space-y-3 text-lede">
        <p>Base Power wrote about <a className="underline underline-offset-2" href={FACTORY_POST}>the software behind its factory</a>: a recipe, units moving through stations, and evidence for every step. A battery is not working when it leaves the factory, though. It still has to reach a home.</p>
        <p>This is the same idea pointed at the field. Each home is a unit. Each step to a working battery is a station. It runs today on {result.units.toLocaleString("en-US")} of Base's Austin installs, using only the city's public permit records.</p>
      </div>
      <Small className="mt-4">
        Built by <a className="font-medium text-foreground underline underline-offset-2 hover:text-brand" href={AUTHOR.url}>{AUTHOR.name}</a>. Independent project. Not affiliated with or endorsed by Base Power or the City of Austin. Public records as of {longDate(table.asOf)}. A prototype: Base has data I do not.
      </Small>

      <div className="mt-8"><FieldBoard definition={definition} initial={lean} map={map} asOf={table.asOf} /></div>

      <div className="mt-4 space-y-4">
        <Panel aria-labelledby="h-recipe">
          <PanelHead id="h-recipe" title="A city is a recipe, not new code" sub="The line above is drawn from this file. Change a step and the board changes. A new city is a new file." />
          <div className="grid gap-4 p-5 sm:p-6 lg:grid-cols-2">
            <div className="min-w-0">
              <p className="mb-2 text-small font-semibold">Austin, version {definition.version} <span className="font-normal text-muted-foreground">· fingerprint {fingerprint(definition)}</span></p>
              <pre className={code}><code>{definitionText}</code></pre>
            </div>
            <div className="min-w-0">
              <p className="mb-2 text-small font-semibold">Houston area, a draft <span className="font-normal text-muted-foreground">· fingerprint {fingerprint(draft)}</span></p>
              <pre className={code}><code>{draftText}</code></pre>
            </div>
          </div>
          <div className="px-5 pb-5 sm:px-6 sm:pb-6"><Note>The fingerprint is computed from the recipe's content, so two different recipes can never share a version. The Houston file is a sketch with no data behind it: I found no open permit feed there.</Note></div>
        </Panel>

        <Panel className="p-5 sm:p-6" aria-labelledby="h-plug">
          <h2 id="h-plug" className="text-h4 text-brand">Plug in real data</h2>
          <div className="mt-3 max-w-[42rem] space-y-3 text-small">
            <p>The board reads one CSV file: a row for each home, a column for each station, and a date in the cell when the home reached it. Leave a cell blank if it has not happened yet.</p>
            <pre className={code}><code>{"unit_id,zip,crew,signed,site,applied,permit,installed,inspection,pto\nS001,78745,Crew B,2026-09-02,2026-09-04,2026-09-09,2026-09-21,2026-10-01,2026-10-06,2026-10-13\nS002,78757,Crew A,2026-10-25,2026-10-27,2026-10-30,2026-11-12,2026-11-21,,"}</code></pre>
            <ul className="list-disc space-y-1.5 pl-5">
              <li>Only <code>zip</code> and two station columns are required. <code>crew</code> and <code>unit_id</code> are optional.</li>
              <li>Add a date column for an open, dashed station and it fills in. Nothing else has to change.</li>
              <li>The file is read in your browser and is not sent anywhere.</li>
              <li>A bad date or an unknown column is reported in plain words, with the row number.</li>
            </ul>
            <p><a className="font-medium underline underline-offset-2" href="/data/field/sample-units.csv">Download the made-up sample file</a> to see the format. Its 240 units are invented.</p>
          </div>
        </Panel>

        <Panel className="p-5 sm:p-6" aria-labelledby="h-not">
          <h2 id="h-not" className="text-h4 text-brand">What this is not</h2>
          <ul className="mt-3 max-w-[42rem] list-disc space-y-2 pl-5 text-small">
            <li><strong className="font-semibold">Not Base's process.</strong> The seven stations are an outsider's reading. Three are measured from city records. The other four are my guess at the line.</li>
            <li><strong className="font-semibold">Not the whole wait.</strong> The city publishes a permit once it is issued, so applications still in review are missing. A final city inspection is not the utility's permission to operate.</li>
            <li><strong className="font-semibold">Not production software.</strong> It is a tested engine, a file format and a board. Real use needs Base's own records, logins and install system.</li>
            <li><strong className="font-semibold">Not one city yet, really.</strong> Austin is the only Texas city I found with open, dated permit records. Dallas publishes issue dates alone.</li>
            <li><strong className="font-semibold">Not a ranking of neighbourhoods.</strong> A ZIP code gets a day count only when at least 10 installs there have passed final inspection and at least 5 were still being followed on that day. Even then, a gap of a few days between two ZIP codes is within the noise.</li>
            <li><strong className="font-semibold">Not a list of homes.</strong> {table.privacy}</li>
          </ul>
        </Panel>

        <Small>
          Source: <a className="underline underline-offset-2" href={table.source.url}>{table.source.title}</a>. {table.source.filter}. Read {longDate(table.built)}. The engine is <code className="rounded bg-grey-20 px-1 py-0.5 text-[12px]">web/lib/field-core.mjs</code> in the <a className="underline underline-offset-2" href={REPO}>public repo</a>, with tests that check it against hand-worked examples.
        </Small>
      </div>
    </Page>
  );
}
