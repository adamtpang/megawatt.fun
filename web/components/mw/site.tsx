import type { ReactNode } from "react";

import { AUTHOR, FOOT, NAV } from "@/lib/site";

const link = "inline-flex min-h-11 items-center whitespace-nowrap rounded-md px-3 text-small font-medium hover:bg-grey-5";

/** megawatt.fun's mark: the station line. The filled station is a measured step, the open one is an assumed step.
    The same drawing is the favicon (public/icon.svg). */
export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="7" fill="currentColor" />
      <path d="M9 16h9.5" stroke="#fff" strokeWidth="2.5" />
      <circle cx="9" cy="16" r="5" fill="#fff" />
      <circle cx="23" cy="16" r="4.5" fill="none" stroke="#fff" strokeWidth="2.5" />
    </svg>
  );
}

/** The header every page shares. The phone menu is a <details>, so it works with JavaScript off. */
export function SiteHeader({ current }: { current?: string }) {
  // A link is lit on its own page and on the pages under it. Only its own page is announced as the current page.
  const list = (extra: string) =>
    NAV.map((t) => {
      const lit = current != null && (current === t.href || !!t.under?.includes(current));
      return (
        <a key={t.href} href={t.href} aria-current={current === t.href ? "page" : undefined} className={`${link} ${extra} ${lit ? "bg-green-5 text-green-90" : "text-foreground"}`}>
          {t.nav}
        </a>
      );
    });
  return (
    <header className="sticky top-0 z-30 bg-card">
      <div className="mx-auto flex h-[var(--header-h)] max-w-[66rem] items-center gap-4 px-4 sm:px-8">
        <a href="/" className="-ml-1 inline-flex min-h-11 items-center gap-2 rounded-md px-1 text-body font-semibold text-brand hover:text-green-100">
          <Mark className="size-5 shrink-0" /><span>megawatt<span className="font-normal text-muted-foreground">.fun</span></span>
        </a>
        <nav aria-label="Main navigation" className="ml-2 hidden items-center gap-0.5 md:flex">{list("")}</nav>
        <details className="group relative ml-auto md:hidden">
          <summary className="-mr-2 flex size-11 cursor-pointer list-none items-center justify-center rounded-md hover:bg-grey-5 [&::-webkit-details-marker]:hidden" aria-label="Menu">
            <svg viewBox="0 0 20 20" className="size-5" aria-hidden="true"><path fill="currentColor" d="M2 14.8h16V16H2zm0-5.4h16v1.2H2zM2 4h16v1.2H2z" /></svg>
          </summary>
          <nav aria-label="Main navigation" className="absolute right-0 top-12 flex w-56 flex-col gap-0.5 rounded-lg bg-card p-2 shadow-md">{list("py-3")}</nav>
        </details>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mx-auto w-full max-w-[66rem] px-4 pb-10 pt-6 text-caption text-muted-foreground sm:px-8">
      <nav aria-label="Site" className="flex flex-wrap gap-x-5 border-t border-border pt-3">
        {FOOT.map(([h, t]) => (
          <a key={h} href={h} className="inline-flex min-h-11 min-w-11 items-center hover:text-foreground hover:underline">{t}</a>
        ))}
      </nav>
      <p className="mt-1 max-w-[42rem]">
        megawatt.fun is an independent project by {AUTHOR.name}. It is not affiliated with or endorsed by Base Power or any company named on it. Figures are public data or labelled estimates.
      </p>
    </footer>
  );
}

export function Page({ current, children }: { current?: string; children: ReactNode }) {
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-40 focus:rounded-md focus:bg-card focus:px-3 focus:py-2">Skip to the page</a>
      <SiteHeader current={current} />
      <main id="main" className="mx-auto w-full max-w-[66rem] flex-1 px-4 pb-8 pt-8 sm:px-8 sm:pt-12">{children}</main>
      <SiteFooter />
    </>
  );
}
