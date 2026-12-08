import type { Metadata } from "next";

import { Front } from "@/components/mw/front";
import { loadZips } from "@/lib/zips";

const TITLE = "megawatt.fun: how long a home battery install takes in your Austin ZIP code";
export function generateMetadata(): Metadata {
  const { city, zips } = loadZips();
  return {
    title: { absolute: TITLE },
    description: `From permit application to a passed final inspection, for ${city.units.toLocaleString("en-US")} Base Power home battery installs in Austin, by ZIP code (${zips.length} of them). Counted from the city's public permit records. Independent. Built by Adam Pang.`,
    alternates: { canonical: "/" },
    openGraph: { title: TITLE, url: "/" },
  };
}

export default function Home() {
  return <Front initial={null} />;
}
