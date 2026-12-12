import type { Metadata } from "next";

import { Page } from "@/components/mw/site";
import { Panel, Small } from "@/components/mw/ui";
import { AUTHOR, FACTORY_POST, REPO } from "@/lib/site";

export const metadata: Metadata = {
  title: "About",
  description: "megawatt.fun is an independent project by Adam Pang: a home battery install tracker built from public permit records. What it is, who built it, and what it is not.",
  alternates: { canonical: "/about" },
};

const h2 = "text-h4 text-brand";
const body = "mt-3 max-w-[42rem] space-y-3 text-small";
const a = "font-medium underline underline-offset-2";

export default function About() {
  return (
    <Page current="/about">
      <h1 className="text-display text-brand text-balance">About megawatt.fun</h1>
      <p className="mt-4 max-w-[42rem] text-lede">megawatt.fun tracks home battery installs like units on a factory line, using public permit records. It is an independent project by {AUTHOR.name}.</p>

      <div className="mt-8 space-y-4">
        <Panel className="p-5 sm:p-6" aria-labelledby="a-what">
          <h2 id="a-what" className={h2}>What it is</h2>
          <div className={body}>
            <p>Base Power published <a className={a} href={FACTORY_POST}>how it built the software that runs its factory</a>: a recipe, units moving through stations, and evidence for every step. I wanted to see how far the same idea goes once a battery leaves the factory.</p>
            <p>So <a className={a} href="/">the field line</a> treats each home as a unit and each step to a working battery as a station. It runs on the City of Austin's open permit records, and it can read a file of real install data in the same format.</p>
            <p>The <a className={a} href="/permits">permit clock</a> is the same records as a report. <a className={a} href="/five">The five tools</a> named in the header each take one problem a home battery company faces. This one, onboarding, is the newest.</p>
          </div>
        </Panel>

        <Panel className="p-5 sm:p-6" aria-labelledby="a-who">
          <h2 id="a-who" className={h2}>Who built it</h2>
          <div className={body}>
            <p>I'm {AUTHOR.name}. I build software quickly and in public. I made this because I want to work on getting more batteries onto more homes, and building the thing seemed a better introduction than describing it.</p>
            <p>The code, the data files, the tests and the full history are in the <a className={a} href={REPO}>public repository</a>. My profile is <a className={a} href={AUTHOR.url}>on GitHub</a>, and you can <a className={a} href="https://cal.com/adamtpang">book a call with me</a>.</p>
          </div>
        </Panel>

        <Panel className="p-5 sm:p-6" aria-labelledby="a-data">
          <h2 id="a-data" className={h2}>Where the numbers come from</h2>
          <ul className="mt-3 max-w-[42rem] list-disc space-y-2 pl-5 text-small">
            <li>Install dates come from the City of Austin's open data, "Issued Construction Permits". Every page states the day the records were read.</li>
            <li>Each install is published as a ZIP code and up to three dates. There are no addresses, permit numbers or locations. ZIP codes with fewer than 15 installs are grouped as "other".</li>
            <li>ZIP code outlines come from the US Census Bureau.</li>
            <li>A percentage is not shown when it would rest on fewer than 15 installs, and an install is never counted as late against a window it is too new for.</li>
            <li>Anything I assumed is labelled as an assumption on the page where it appears.</li>
          </ul>
        </Panel>

        <Panel className="p-5 sm:p-6" aria-labelledby="a-not">
          <h2 id="a-not" className={h2}>What it is not</h2>
          <ul className="mt-3 max-w-[42rem] list-disc space-y-2 pl-5 text-small">
            <li><strong className="font-semibold">Not Base Power's.</strong> megawatt.fun is not affiliated with or endorsed by Base Power, the City of Austin, Austin Energy or any company named on it. The colors and type follow Base's public website as a nod to the company it is about. There is no Base logo, and nothing here speaks for Base.</li>
            <li><strong className="font-semibold">Not inside knowledge.</strong> Everything is built from public records. Base has data I do not, and where the two disagree, Base's is right.</li>
            <li><strong className="font-semibold">Not production software.</strong> It is a prototype: a tested engine, a file format and a board.</li>
            <li><strong className="font-semibold">Not advice.</strong> Nothing here is financial, legal or engineering advice, and no real battery is controlled.</li>
          </ul>
        </Panel>

        <Small>Found a mistake? <a className="underline underline-offset-2" href={REPO + "/issues"}>Open an issue</a> with the page, what you saw, and a source. Other ways to reach me are on the <a className="underline underline-offset-2" href="/contact">contact page</a>.</Small>
      </div>
    </Page>
  );
}
