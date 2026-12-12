import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Front } from "@/components/mw/front";
import { loadZips } from "@/lib/zips";

// One page per ZIP code that the public file names (15 installs or more). Nothing else matches this route.
export const dynamicParams = false;
export const generateStaticParams = () => loadZips().zips.map((z) => ({ zip: z.zip }));

type Props = { params: Promise<{ zip: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { zip } = await params;
  const { zips, city } = loadZips(), z = zips.find((p) => p.zip === zip);
  if (!z) return {};
  const card = `/og/${zip}.png`; // drawn at build time by app/og/[file]/route.tsx
  const title = `${zip}: how long a home battery install takes · megawatt.fun`;
  const lead = z.halfByDay != null
    ? `Half of the ${z.units} Base Power home battery installs in Austin ZIP code ${zip} pass final inspection within ${z.halfByDay} days of the permit application (${city.halfByDay} days across Austin).`
    : `${z.units} Base Power home battery installs are on record in Austin ZIP code ${zip}. It is too early to say how long half of them take to pass final inspection.`;
  return { title: { absolute: title }, description: `${lead} ${z.waiting} are still waiting. From the city's public permit records. Independent.`, alternates: { canonical: `/${zip}` },
    openGraph: { title, url: `/${zip}`, siteName: "megawatt.fun", type: "website", images: [{ url: card, width: 1200, height: 630, alt: lead }] },
    twitter: { card: "summary_large_image", images: [card] } };
}

export default async function ZipPage({ params }: Props) {
  const { zip } = await params;
  if (!loadZips().zips.some((z) => z.zip === zip)) notFound();
  return <Front initial={zip} />;
}
