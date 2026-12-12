// Checks the assembled site in ../dist, the exact files Vercel serves. Run after `npm run site`: node check-dist.mjs
// It reads the built pages, so it catches what the unit tests cannot: a page that did not build, a header that
// differs between the React pages and the older pages, a private file that slipped in, a stale headline number.
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = join(import.meta.dirname, ".."), DIST = join(ROOT, "dist");
const problems = [];
const check = (ok, what) => { if (!ok) problems.push(what); };
const page = (name) => { const p = join(DIST, name); check(existsSync(p), `${name} is missing`); return existsSync(p) ? readFileSync(p, "utf8") : ""; };
const text = (html) => html.replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<style[\s\S]*?<\/style>/g, " ").replace(/<!--[\s\S]*?-->/g, "").replace(/<[^>]+>/g, " ").replace(/&#x27;|&#39;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ");

// 1. The pages exist and say what they are.
const home = page("index.html"), how = page("how.html"), about = page("about.html"), permits = page("permits.html"), five = page("five.html");
check(/How long does a home battery install take in your ZIP code\?/.test(text(home)), "homepage does not ask its question");
check(/href="\/how"/.test(home), "homepage does not link to how this works");
check(/tracked like a unit on a factory line/.test(text(how)), "the how page headline is not the field line");
check(/What this is not/.test(text(how)), "the how page lost its cautions");
check(/City of Austin/.test(text(home)), "homepage does not name its data source");
check(/Adam Pang/.test(text(about)) && !/Pangelinan/.test(about), "about page byline");
check(/noindex/.test(permits), "permit clock should stay out of search engines");
check(/Not affiliated/i.test(text(five)), "the five-tools page lost its independence line");
check(/og\.png\?v=3/.test(home), "homepage does not point at the current link preview card");

// 2. The headline number on the page is the one the engine computes from the data file.
const { run, unitsFromTable } = await import(pathToFileURL(join(ROOT, "web/lib/field-core.mjs")).href);
const definition = JSON.parse(readFileSync(join(ROOT, "data/field/processes/austin-tx.v1.json"), "utf8"));
const table = JSON.parse(readFileSync(join(ROOT, "data/field/austin-tx.units.json"), "utf8"));
const r = run(definition, unitsFromTable(table), table.asOf);
check(r.headline.halfByDay != null && new RegExp(`\\b${r.headline.halfByDay}\\b`).test(text(home)), `homepage does not show the computed headline (${r.headline.halfByDay} days)`);
check(text(home).includes(r.units.toLocaleString("en-US")), `homepage does not show the unit count (${r.units})`);

// 2b. Every named ZIP code has its own page, and the figure on it is the engine's for that ZIP code alone. A day count
// is shown only when at least 10 installs there have passed inspection and at least 5 were still followed on that day.
const all = unitsFromTable(table), zips = [...new Set(all.map((u) => u.zip))].filter((z) => z !== "other" && table.zipShapes[z]);
check(zips.length >= 15, `only ${zips.length} ZIP code pages would be built`);
let dayCounts = 0;
for (const z of zips) {
  const zr = run(definition, all.filter((u) => u.zip === z), table.asOf), t = text(page(`${z}.html`));
  const solid = zr.headline.finished >= 10 && zr.headline.halfAtRisk >= 5 && zr.headline.halfByDay != null;
  if (solid) { dayCounts++; check(t.includes(`within ${zr.headline.halfByDay} days of the permit application`), `${z}.html does not show its computed figure (${zr.headline.halfByDay} days)`); }
  else check(/Too early to say/.test(t) && !/pass the city's final inspection within \d+ days/.test(t), `${z}.html shows a day count that rests on too few installs`);
  check(t.includes(`ZIP code ${z}, Austin`), `${z}.html does not name its ZIP code`);
}

// 3. Every page, React or older, carries the same six header links (the five tools, then About), the same footer
// links to the permit clock and the five-tools page, and the independence line.
const HEADER = ["/markets", "/utilities", "/supplychain", "/financing", "/", "/about"], LABELS = ["Markets", "Utilities", "Supply chain", "Financing", "Onboarding", "About"];
const FOOTER = ["/permits", "/five", "/about", "/sources", "/contact", "/privacy"];
const walk = (dir, rel = "") => readdirSync(dir).flatMap((n) => statSync(join(dir, n)).isDirectory() ? walk(join(dir, n), rel + n + "/") : [rel + n]);
const files = walk(DIST);
for (const f of files.filter((f) => /^[^/]+\.html$/.test(f) && !/^(404|_not-found)\.html$/.test(f))) {
  const html = readFileSync(join(DIST, f), "utf8"), header = (html.match(/<header[\s\S]*?<\/header>/) || [""])[0];
  if (!header) continue; // a few standalone documents have no site header
  for (const href of HEADER) check(header.includes(`href="${href}"`), `${f}: header is missing ${href}`);
  const labels = [...header.matchAll(/<nav[\s\S]*?<\/nav>/g)].map((m) => [...m[0].matchAll(/<a [^>]*>([^<]+)<\/a>/g)].map((a) => a[1]).join(" | "));
  check(labels.length > 0 && labels.every((l) => l === LABELS.join(" | ")), `${f}: header reads "${labels[0]}", not the five tools then About`);
  const footer = (html.match(/<footer[\s\S]*?<\/footer>/g) || []).pop() || "";
  for (const href of FOOTER) check(footer.includes(`href="${href}"`), `${f}: footer is missing ${href}`);
  check(/Not affiliated|not affiliated/.test(html), `${f}: independence line is missing`);
}

// 4. Nothing private or unfinished is served.
for (const f of files) {
  check(!/(PPNeueMontreal|CLAUDE|AGENTS|HANDOFF|CONTINUE_FROM|PROMPT_|SPEC_|STATUS\.md|\.env)/i.test(f), `${f} should not be served`);
  check(!/^(interviews|scripts|tests|analysis|web|api)\//.test(f), `${f} should not be served`);
  if (/\.(html|css|js|json|txt|xml)$/.test(f) && !f.startsWith("_next/")) check(!readFileSync(join(DIST, f), "utf8").includes(String.fromCharCode(0x2014)), `${f} contains an em dash`);
}
// The install table publishes a ZIP code and dates only.
check(JSON.stringify(table.columns) === JSON.stringify(["zip", "applied", "permit", "inspection"]), "install table columns changed: check nothing identifying was added");

if (problems.length) { console.error(problems.map((p) => "  x " + p).join("\n")); console.error(`${problems.length} problem(s) in dist`); process.exit(1); }
console.log(`dist ok: ${files.length} files, headline ${r.headline.halfByDay} days over ${r.units} units, ${zips.length} ZIP code pages (${dayCounts} with a day count)`);
