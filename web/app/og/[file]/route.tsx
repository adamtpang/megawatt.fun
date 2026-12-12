import { ImageResponse } from "next/og";

import { loadZips } from "@/lib/zips";

// One link preview card per ZIP code page, written as a plain PNG at build time: /og/78704.png.
// The figures are the same ones the page shows, from the same engine. Nothing is typed in here.
export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => loadZips().zips.map((z) => ({ file: `${z.zip}.png` }));

const C = { page: "#f0eeeb", ink: "#292826", soft: "#54524f", rule: "#d8d7d5", brand: "#1e4d2b", slow: "#742c0b" };
const longDate = (iso: string) => new Date(iso + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const { zips, city, asOf } = loadZips(), z = zips.find((p) => `${p.zip}.png` === file);
  if (!z) return new Response("Not found", { status: 404 });
  const gap = z.halfByDay != null && city.halfByDay != null ? z.halfByDay - city.halfByDay : null;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: C.page, color: C.ink, padding: "48px 72px 40px" }}>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 34 }}>Home battery installs in ZIP code {z.zip}, Austin</div>
          {z.halfByDay != null ? (
            <div style={{ display: "flex", alignItems: "baseline", color: C.brand, marginTop: 8 }}>
              <div style={{ display: "flex", fontSize: 230, lineHeight: 1, letterSpacing: -7 }}>{z.halfByDay}</div>
              <div style={{ display: "flex", fontSize: 56, marginLeft: 22 }}>days</div>
            </div>
          ) : (
            <div style={{ display: "flex", color: C.brand, fontSize: 120, lineHeight: 1, letterSpacing: -3, marginTop: 56, marginBottom: 54 }}>Too early to say</div>
          )}
          <div style={{ display: "flex", flexWrap: "wrap", fontSize: 30, lineHeight: 1.35, color: C.soft, marginTop: 4, maxWidth: 1000 }}>
            {z.halfByDay != null
              ? `Half of the ${z.units} installs here pass the city's final inspection within ${z.halfByDay} days of the permit application.`
              : `${z.finished} of the ${z.units} installs here have passed final inspection so far. Not yet enough for a reliable day count.`}
          </div>
          {city.halfByDay != null ? (
            <div style={{ display: "flex", fontSize: 30, lineHeight: 1.35, marginTop: 2 }}>
              <span style={{ color: C.soft }}>Across Austin it is {city.halfByDay} days.</span>
              {gap != null ? <span style={{ marginLeft: 10, color: gap > 0 ? C.slow : C.brand }}>{gap === 0 ? "The same here." : `${Math.abs(gap)} days ${gap > 0 ? "slower" : "quicker"} here.`}</span> : null}
            </div>
          ) : null}
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderTop: `2px solid ${C.rule}`, paddingTop: 20, fontSize: 22, color: C.soft }}>
          <div style={{ display: "flex", alignItems: "center", flexShrink: 0, color: C.brand, fontSize: 28 }}>
            <svg width="40" height="40" viewBox="0 0 32 32" style={{ marginRight: 14 }}>
              <rect width="32" height="32" rx="7" fill={C.brand} />
              <path d="M9 16h9.5" stroke="#fff" strokeWidth="2.5" />
              <circle cx="9" cy="16" r="5" fill="#fff" />
              <circle cx="23" cy="16" r="4.5" fill="none" stroke="#fff" strokeWidth="2.5" />
            </svg>
            megawatt.fun
          </div>
          <div style={{ display: "flex", flexShrink: 0 }}>Public permit records as of {longDate(asOf)}. Not affiliated with Base Power.</div>
        </div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
