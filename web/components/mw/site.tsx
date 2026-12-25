import type { ReactNode } from "react";

import { AUTHOR, FOOT, NAV } from "@/lib/site";

const link = "inline-flex min-h-11 items-center whitespace-nowrap rounded-md px-3 text-small font-medium";

/** megawatt.fun's mark: a home battery, charging. The same drawing is the favicon (public/icon.svg). */
export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="7" fill="currentColor" />
      <rect x="13" y="4.25" width="6" height="3.5" rx="1" fill="#fff" />
      <rect x="9.25" y="7.75" width="13.5" height="19.5" rx="3" fill="none" stroke="#fff" strokeWidth="2.5" />
      <path d="M17.6 11.2l-5.1 7h3.1l-1.2 5.1 5.1-7h-3.1z" fill="#b2dd79" />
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
        <a key={t.href} href={t.href} aria-current={current === t.href ? "page" : undefined} className={`${link} ${extra} ${lit ? "bg-green-20 text-green-90" : "text-white hover:bg-white/10"}`}>
          {t.nav}
        </a>
      );
    });
  return (
    <header className="sticky top-0 z-30 bg-grey-100 text-white">
      <div className="mx-auto flex h-[var(--header-h)] max-w-[66rem] items-center gap-4 px-4 sm:px-8">
        <a href="/" className="-ml-1 inline-flex min-h-11 items-center gap-2 rounded-md px-1 text-body font-semibold text-white hover:text-green-20">
          <Mark className="size-5 shrink-0 text-green-90" /><span>megawatt<span className="font-normal text-grey-40">.fun</span></span>
        </a>
        <nav aria-label="Main navigation" className="ml-2 hidden items-center gap-0.5 md:flex">{list("")}</nav>
        <details className="group relative ml-auto md:hidden">
          <summary className="-mr-2 flex size-11 cursor-pointer list-none items-center justify-center rounded-md hover:bg-white/10 [&::-webkit-details-marker]:hidden" aria-label="Menu">
            <svg viewBox="0 0 20 20" className="size-5" aria-hidden="true"><path fill="currentColor" d="M2 14.8h16V16H2zm0-5.4h16v1.2H2zM2 4h16v1.2H2z" /></svg>
          </summary>
          <nav aria-label="Main navigation" className="absolute right-0 top-12 flex w-56 flex-col gap-0.5 rounded-lg bg-grey-100 p-2 shadow-md ring-1 ring-grey-80">{list("py-3")}</nav>
        </details>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="bg-green-90 text-caption text-white">
      <div className="mx-auto w-full max-w-[66rem] px-4 pb-10 pt-6 sm:px-8">
        <nav aria-label="Site" className="flex flex-wrap gap-x-5">
          {FOOT.map(([h, t]) => (
            <a key={h} href={h} className="inline-flex min-h-11 min-w-11 items-center hover:text-green-5 hover:underline">{t}</a>
          ))}
        </nav>
        <p className="mt-1 max-w-[42rem] text-green-5">
          megawatt.fun is an independent project by {AUTHOR.name}. It is not affiliated with or endorsed by Base Power or any company named on it. Figures are public data or labelled estimates.
        </p>
      </div>
    </footer>
  );
}

/** The opening band of a page: charcoal, edge to edge, with a label chip and a white heading. */
export function Hero({ chip, title, children }: { chip?: string; title: string; children?: ReactNode }) {
  return (
    <div className="bg-grey-100 text-white">
      <div className="mx-auto w-full max-w-[66rem] px-4 py-10 sm:px-8 sm:py-16">
        {chip ? <p className="mb-4 inline-block rounded-sm bg-white px-2 py-0.5 text-[12px] leading-[1.5] font-medium tracking-[.48px] text-grey-100 uppercase">{chip}</p> : null}
        <h1 className="max-w-[18ch] text-[2.5rem] leading-[1.1] font-semibold text-balance sm:text-[3rem]">{title}</h1>
        {children}
      </div>
    </div>
  );
}

export function Page({ current, hero, children }: { current?: string; hero?: ReactNode; children: ReactNode }) {
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-40 focus:rounded-md focus:bg-card focus:px-3 focus:py-2">Skip to the page</a>
      <SiteHeader current={current} />
      {hero ? (
        <main id="main" className="flex-1">
          {hero}
          <div className="mx-auto w-full max-w-[66rem] px-4 pb-12 pt-8 sm:px-8">{children}</div>
        </main>
      ) : (
        <main id="main" className="mx-auto w-full max-w-[66rem] flex-1 px-4 pb-12 pt-8 sm:px-8 sm:pt-12">{children}</main>
      )}
      <SiteFooter />
    </>
  );
}
