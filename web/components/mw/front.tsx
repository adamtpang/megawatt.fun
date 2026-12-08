import { SiteFooter, SiteHeader } from "@/components/mw/site";
import { ZipExplorer } from "@/components/mw/zip-explorer";
import { loadZips } from "@/lib/zips";

/** The front page and every ZIP code page are the same screen, opened on a different place. */
export function Front({ initial }: { initial: string | null }) {
  const { asOf, city, zips, shapes, points, unnamed } = loadZips();
  const first = zips.some((z) => z.zip === "78704") ? "78704" : zips[0].zip;
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-40 focus:rounded-md focus:bg-card focus:px-3 focus:py-2 focus:ring-2 focus:ring-ring">Skip to the page</a>
      <SiteHeader current="/" />
      <main id="main" className="flex flex-1 flex-col">
        <ZipExplorer city={city} zips={zips} shapes={shapes} points={points} asOf={asOf} initial={initial} first={first} unnamed={unnamed} />
      </main>
      <SiteFooter />
    </>
  );
}
