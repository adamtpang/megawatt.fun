# megawatt.fun

[![test](https://github.com/adamtpang/megawatt.fun/actions/workflows/test.yml/badge.svg)](https://github.com/adamtpang/megawatt.fun/actions/workflows/test.yml)

**The field line.** Every home battery install tracked like a unit on a factory line: a written recipe of stations, each unit moving through them, a dated piece of evidence for each step, and a list of the units that are stuck.

Base Power described [the software that runs its factory](https://www.basepowercompany.com/inside/building-the-software-behind-bases-factory). This project asks how far the same idea goes after a battery leaves the factory, using only public records.

[Live site](https://megawatt.fun) · Built by Adam Pang · Independent. Not affiliated with or endorsed by Base Power.

## What it runs on

- **Data:** the City of Austin's open "Issued Construction Permits" data (dataset `3syk-w9eu`). 904 home battery permits issued to Base Power since 1 July 2026, as of 30 November 2026.
- **What public records can measure:** three of the seven stations (permit applied for, permit issued, final inspection passed). The other four are assumed steps and are labelled that way on the page. They are not Base Power's own process.
- **Privacy:** one row per install with a ZIP code and three dates. No street addresses, permit numbers or coordinates. ZIP codes with fewer than 15 installs are written as "other".
- **The headline number** counts installs that are still waiting, not only the finished ones (a Kaplan-Meier estimate), so it does not look faster than it is. A single ZIP code gets a day count only when at least 10 installs there have passed inspection and at least 5 were still being followed on that day; otherwise its page says it is too early.

## Pages

| Page | What it is |
| --- | --- |
| [/](https://megawatt.fun/) | The front door: how long an install takes in your Austin ZIP code, on a map. Each ZIP code has its own link, such as [/78704](https://megawatt.fun/78704) |
| [/how](https://megawatt.fun/how) | The field line: stations, handoff times, the stuck list, what the figures cannot tell you, and a loader for your own file |
| [/permits](https://megawatt.fun/permits) | The same records as a report, by month and ZIP code |
| [/five](https://megawatt.fun/five) | Five earlier tools (markets, utilities, supply chain, financing, onboarding) |
| [/about](https://megawatt.fun/about) | Who built it, what it is not |

## Plug in your own data

The [how this works](https://megawatt.fun/how) page loads a CSV in the browser. Nothing is uploaded. One row per unit, one column per station date:

```csv
unit_id,zip,crew,signed,site,applied,permit,installed,inspection,pto
S001,78745,Crew B,2026-09-02,2026-09-04,2026-09-09,2026-09-21,2026-10-01,2026-10-06,2026-10-13
```

- A recipe is a JSON file in `data/field/processes/`. Each recipe has a fingerprint, so a result always names the exact recipe it was computed with.
- `data/field/sample-units.csv` is a made-up sample of 240 units for trying the loader. It is not real data.

## Build and check

```bash
python scripts/field-units.py            # fetch the permit records and rebuild data/field/austin-tx.units.json
cd web && npm ci && npm run site         # build the React pages and assemble ../dist, the files Vercel serves
npm run check                            # check the built pages
npm run preview                          # serve ../dist at http://localhost:8765
```

- The engine is `web/lib/field-core.mjs`, one plain file shared by the browser, the build and the tests (`tests/field.test.cjs`).
- The app is Next.js with a static export, in `web/`. Older hand-written pages at the repo root are copied underneath it. See `web/README.md`.

# Earlier work

Everything below describes the earlier tools, which are still served and linked from [/five](https://megawatt.fun/five).

## Try it out

The API is already running. Ask it how it's doing:

```bash
curl -s https://megawatt.fun/api/v1/health
```

It replies with `"status":"ok"`, the build, and the date of every data file. Then ask what one battery earns at a Houston ZIP:

```bash
curl -s -X POST https://megawatt.fun/api/v1/home \
  -H 'Content-Type: application/json' \
  -d '{"query": "77002", "preset": "suburban"}'
```

Nothing you send is stored. [docs/api.md](docs/api.md) has the request shape.

## How it works

Each tool is three layers, and the page and the API share the bottom two:

1. **Public data with sources**, one file per tool in `data/`. Every number is tagged sourced (with a link and a date), partly sourced, or assumption. Changing a number never needs a code change.
2. **A pure core**, `*-core.js`, with no DOM. It validates a company's file and does the math. The same file runs in the browser, in the API (`api/v1/*.js`) and in the tests.
3. **The page**, which renders the core's result on Base's public design system (tokens and components in `site.css`, see [docs/design-system.md](docs/design-system.md)).

The rule that matters most: a company's file is checked strictly before anything uses it. A file with any problem is not used, and every problem is listed by row ("Row 4: high is below low"), so it can be fixed in one pass. Numbers from the file are tagged **Yours**; public numbers keep their sources.

| Piece | Public data | Core |
| --- | --- | --- |
| Home battery ROI | `data/zone-value.json`, `data/finance-defaults.json`, `data/zip-launch.json` | `home-roi-core.js` (calls `market-core.js`, `market-score.js`, `finance-core.js`) |

## Run the tests

```bash
node --test tests/*.test.cjs
python -m pytest -q tests
go test ./...
```

CI runs all three on every push (`.github/workflows/test.yml`), and also checks that `plug-and-play.html` matches `docs/plug-and-play/*.md` (rebuild with `python scripts/build-plug-docs.py`).

## The Kardashev guide

A working plan for humanity to climb the Kardashev scale: measured energy, physical milestones, infrastructure workstreams, and concrete contributions. Battery dispatch is one supporting experiment.

## Run the website locally

```sh
python scripts/serve.py
```

Open http://127.0.0.1:8765. Plain HTML, CSS and JavaScript; no build step or dependencies. `index.html`, `climb.css` and `climb.js` implement the roadmap. `tools.html` preserves the energy tools; `kardashev.html` preserves the earlier analysis with a supersession notice. The local server supports clean HTML routes but does not emulate the live-prices serverless API.

Run `node --test tests/climb.test.cjs` for milestone arithmetic and baseline consistency. The source snapshot is `data/kardashev-baseline.json`; changing the baseline requires updating both static copy and calculator constants. The baseline is primary energy, not an interchangeable measure of useful electricity.

## Maintain the progress scorecard

`data/progress-scorecard.json` is the reviewed source of truth for six indicators. Every entry records geography, observation period, definition, comparison type, source evidence and limitations. Update the snapshot only after reviewing the cited release; do not subtract values across revised report editions without a consistent comparison. The review deadline is a maintenance target, not an automation.

```sh
python scripts/render-scorecard.py
python scripts/render-scorecard.py --check
python -m unittest discover -s tests -p "test_*.py"
```

The renderer updates static HTML in `index.html` and the public CSV so all indicators remain readable without JavaScript. `climb.js` adds geography filters. There are no live metric API calls. US examples are explicitly regional; price is a cost proxy, not household affordability.

For deployment, run `python scripts/package-site.py` and deploy only the printed staging directory. Its allowlist excludes private drafts and session history.

## Suite

`/notes` is the index. Two questions: which states have a faster public path to a launch, and what cash flow one home battery would have produced on historical ERCOT load-zone prices. Both say what the public record does not contain.

## Financing a home battery

`/notes/financing-a-home-battery` dispatches one battery against ERCOT day-ahead load-zone prices, report 13060, for the complete years 2018 through 2025. The default energy is the published Base Core size, 39.2 kWh. Power, efficiency, fade, term, and capital cost are labeled illustrations where Base does not publish them. Debt service is blank until a $/kWh is set.

```sh
python3 analysis/build_financing.py
```

The script caches yearly workbooks in `analysis/cache/ercot-lz/` and writes `data/financing.json`.

## Make, move, store, sell

`/notes/kardashev-stack` ranks those four jobs by whether they change K. K counts average primary power. Storage and retail do not add joules on their own. The slider uses `data/kardashev-baseline.json`: at 20.12 TW, +0.001 K is 469 GW of new average primary power. The page is an outside reading of public interviews. It is not a Base roadmap.

## Expansion map

`/notes/expansion-map` ranks states, and utilities with at least 10,000 residential customers, for a home-battery program. The score is a weighted average of percentile ranks. A missing factor is left out of that row's denominator. It is not stored as zero. The map colors those scores as tiers: S is a rounded score of 68 or higher, A is 58–67, B is 48–57, C is 38–47, and Later is under 38. Each state line names its two strongest weighted factors and, when one sits below the midpoint, the factor that constrains it. The bands move with the sliders. They are a reading of the public score.

```sh
python3 -m pip install openpyxl pyshp
python3 analysis/build_expansion.py
```

The script downloads into `analysis/cache/` (gitignored) and writes `data/expansion-map.json`. Sliders in `notes/expansion-map.js` use the same percentile function as `analysis/score.py`. Shared numeric cases live in `tests/fixtures/expansion-score-cases.json`.

Sources and vintages are on the page. In short: Census ACS 2024 5-year table B25032 for owner-occupied one-unit homes; EIA-861 2025 final (released 7 Oct 2026) for SAIDI, SAIFI, retail delivery share, RTO tags, net-metered batteries, demand response, and dynamic pricing; FEMA National Risk Index counties for storm and heat. The Texas section is ERCOT day-ahead node prices minus the settlement load zone (report NP4-190-CD), over the files on the public list at build time.

SolarAPP+ permitting was not scored: the jurisdiction CSV returned HTTP 403, and the HTML table was only an alphabetical fragment. No national home-battery interconnection timeline was retrieved. Price volatility outside ERCOT was not filled in with a zero.

The map marks are public footprint, not score bonuses. Texas is the operating retail market. Illinois is Base Retail's ComEd offer (ARES 26-0121). Georgia is a reported Central Georgia EMC plan for 2027, from a secondary article. Connecticut is a hiring post. This site is not affiliated with Base Power.

## Where batteries earn the most

`/notes/where-batteries-earn-most` ranks ERCOT resource nodes in load zones Houston, North, and South by day-ahead basis: node settlement price minus the load-zone price, same hour. The public nodal list is about a month. This snapshot is delivery dates 2026-09-27 through 2026-10-28, report NP4-190-CD. It is not a year, and it is not interpolated.

```sh
python3 analysis/build_congestion.py
```

Optional: `python3 -m pip install pyshp` if you want the script to be able to draw a Texas outline. The current HIFLD name join matched too few of the top nodes, so the page is a ranked chart and the map is omitted on purpose. The script writes `data/congestion.json` and refreshes the findings in `notes/where-batteries-earn-most.html`. Cached downloads stay in `analysis/cache/`.

LZ_LCRA and LZ_AEN were checked. The Base post and the 11 August 2026 DSWG deck name Houston, North, and South. The settlement-point file tags resource nodes to those three zones plus West. Phase 4, in the 7 October 2026 WMS deck, dispatches nodally and still settles at the load zone. The basis is a proxy for that gap. It is not a 100 MW revenue forecast. The note is independent of Base Power.

## Supporting dispatch work

### Dispatch Bench (`/bench`)

Interactive replay of the recorded 2026-09-30 Houston price day against simulated devices. Compare hold, clock, unguarded price and guarded price policies under duplicate deliveries, expiry, stale telemetry and synthetic forecast timing error. Household reserve and efficiency are configurable; command ledgers, cash versus ending-inventory accounting, exportable traces and share links make the outcomes inspectable.

```sh
node --test tests/bench.test.cjs tests/base.test.cjs
node scripts/replay-bench.cjs
```

See [the five-minute engineer guide and model limits](demo/dispatch-bench/README.md). This reuses `base-core.js` and adds a pure command reducer in `dispatch-bench-core.js`; it is an offline simulation with no durable workers or device control. The packaging allowlist includes current guide/battery pages and the bench source ZIP, and excludes private event/application drafts.

### Original Go study

An independent Go demonstration, not affiliated with Base Power and using no proprietary Base data.

**Start here: [five-minute dispatch study](demo/dispatch-study/README.md).** It improves the existing planner and compares idle, fixed-clock, forecast-committed, and hindsight schedules under synthetic price error, battery losses, and a backup reserve.

```sh
go test ./...
go run ./cmd/dispatch-study
```

Go 1.22+; standard library only, no network needed. Results are written to `demo/dispatch-study/results/`. These are stress scenarios, not a historical backtest or validated customer economics.

## Existing day planner

```sh
go run .
go run . -csv data/ercot-dam-hubavg-2026-08-13.csv -kwh 25 -kw 5 -eff .88
go run . -live
```

`dispatch.PlanDay` finds the best closed, single charge-then-discharge cycle on the supplied hourly price vector. All charging precedes all discharging; profitable marginal energy is selected, including partial cycles. Prices must have unique nonempty interval labels in chronological order. The API assumes one hour per row; it does not infer duration from labels. The legacy CLI has no backup reserve; the study adds one.

Loss convention: grid energy enters storage without loss; discharge delivers stored energy times round-trip efficiency. Capacity uses this simplified charge-side storage convention. This is not a calibrated physical battery model.

The vendored CSV is labeled by prior repository work as an ERCOT day-ahead hub-average capture from 2026-08-13; a trimmed three-row parser fixture includes a claimed capture timestamp, but no complete raw response was found, so the full CSV provenance was not independently revalidated in this audit. The experiment uses separately generated, clearly synthetic data. `ercot.FetchDayAhead` reads the public dashboard feed; network access may be blocked.

## Corrections to the earlier framing

The original README and page called energy-only arbitrage a "floor." That was unsupported: perfect realized-price knowledge can overstate achievable dispatch proceeds, while excluding other services can understate total value. Neither direction dominates in general. Known day-ahead prices are not inherently a look-ahead error if they are genuinely executable before delivery; the old model did not establish that trading/settlement path and cannot represent real-time profitability.

One favorable day does not establish annual revenue, fleet profitability, or the share of value from ancillary services, retail hedging, or resilience. Annualized CLI output has been removed. Identical-battery scaling is arithmetic only and ignores market impact and fleet heterogeneity.

The old planner also forced excessive energy through each candidate boundary. A regression with prices `[0,50,0,50,0,50]`, capacity 3 kWh, power 1 kW and efficiency 1 returned $0.05; selecting two profitable kWh returns $0.10. The implementation now matches marginal buy/sell quantities, with independent exhaustive-oracle and physical-accounting tests.

`dispatch/capex.go` remains illustrative amortization arithmetic with assumed presets, not verified Base costs. Neither a single day's proceeds nor these presets establish investment viability. See the [audit](demo/dispatch-study/AUDIT.md).

Other static energy-history pages remain in the repository.

## Your battery today (`/base`)

A concept member screen: what a Texas home battery did in the last 24 hours, in plain words.
Built after the Base Power x AITX Talent Hackathon (Austin, 25 to 27 September 2026). Not
affiliated with Base Power.

**What it shows**

1. Today in one sentence, generated from the day's data.
2. The day's power price, with the hours the battery charged, powered the home (and sent extra to
   the grid), or held its backup, labeled directly on the chart.
3. Backup right now, in hours at the home's usual use, with a home-size picker.
4. Outage mode: what stays on, for how long, and what to turn off to stretch it.
5. How it works, in three lines.

**Data**

- Real: ERCOT day-ahead settlement point prices for Houston Hub (`HB_HOUSTON`), fetched live through
  `/api/prices` and cached in `data/ercot-dam-houston.json` with its source URL and download time.
- Real: battery size 39.2 kWh (smaller Base Core, pv magazine USA, 2026-08-04); average Texas home
  1,096 kWh a month (EIA 2024, Table 5A).
- Assumed, and labeled on the page: 5 kW charge rate, 88% round trip, half the battery kept as
  backup, the shape of a day's home use, and appliance running power.
- Simulated: what the battery did. Not Base's control logic, fleet behavior, or revenue.

**Failure behavior**

- Live prices missing or older than 2 days: shows the last good cached day and says so.
- Battery report missing: shows "We can't reach your battery right now" and no numbers.
- Try it: `/base?prices=offline`, `/base?battery=offline`.
- Tests: `node --test tests/base.test.cjs` (includes the planner's marginal-matching regression from
  `demo/dispatch-study/AUDIT.md`).

**What I'd build next**

- Read the member's real battery telemetry and meter data instead of a simulated day.
- Real-time (15-minute) prices, and a "what happened while you slept" push notification.
- A monthly view: backup readiness, outages covered, and bill impact, stated only where measured.
- Outage mode driven by live circuit data, so "what to turn off" is specific to the home.


## Texas market intelligence (`/deploy`)

Public ERCOT annual DAM/RTM files now cover 15 settlement points: five hubs, two hub averages and eight load zones. The cached snapshot spans October 2025–September 2026, retrieved October 19, 2026; ingestion selects the latest twelve complete Central calendar months and rejects incomplete hours. Run `python scripts/ingest-deployment.py --fetch` after installing `scripts/requirements-market.txt`, then `node scripts/replay-deployment.cjs`. Raw-file hashes and dates are in `data/deployment/manifest.json`.

Dispatch charges 01:00–05:00 and discharges 17:00–21:00 Central, with losses and a reserve, against real-time prices. Monthly energy-only P&L retains losses; idle earns $0. DAM–RT spreads are diagnostics, not revenue. Property scoring exposes all four weights and withholds scores for missing active inputs. No real properties have been qualified.

Unsourced scenario numbers: 25 kWh, 5 kW, 88% efficiency, 20% reserve, zero wear cost, dispatch hours, $100/MWh spike threshold, top-three spike hours, county 70/30 weights and property 40/20/20/20 weights. The optional property example is fictional; costs, areas, feeder capacity and eligibility are labeled synthetic. Base compensation, actual installation/operating costs, tariffs, loads, ancillary and reliability value are unknown. See the [five-minute demo README](demo/texas-deployment/README.md#market-intelligence-interface-and-unsourced-numbers) for every example value, method, source and test command.


## Deployment operations (`/ops`)

A Base-inspired 3D capacity study using Airsup's MIT discrete-event engine. Change crews, commissioning capacity, visit duration and queues to see the next constraint. All operating inputs are synthetic; the page is not Base telemetry or a forecast of actual operations. [Method, assumptions, video workflow and credits](demo/deployment-ops/README.md). Run `node --test tests/ops.test.cjs` and `node scripts/replay-ops.cjs` to reproduce the comparison. `FEATURE-PARITY.md` records the reference research and remaining gaps.
