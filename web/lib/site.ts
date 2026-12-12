// The site's own facts, in one place: the header, the byline and the independence line.

export const AUTHOR = { name: "Adam Pang", url: "https://github.com/adamtpang" };
export const REPO = "https://github.com/adamtpang/megawatt.fun";
export const INDEPENDENT = "Independent project. Not affiliated with or endorsed by Base Power.";

// The header names the five tools, then About. Onboarding is the front door: the ZIP code lookup at /, with every
// ZIP code page, /how and the permit clock (/permits, the same records as a report) under it. `under` lists the pages
// that light Onboarding up without being the page it links to. /five, the page about all five, is linked from the footer.
export const NAV: readonly { href: string; nav: string; under?: readonly string[] }[] = [
  { href: "/markets", nav: "Markets" },
  { href: "/utilities", nav: "Utilities" },
  { href: "/supplychain", nav: "Supply chain" },
  { href: "/financing", nav: "Financing" },
  { href: "/", nav: "Onboarding", under: ["/how", "/permits"] },
  { href: "/about", nav: "About" },
];
// The footer's links, the same on the React pages and the older ones.
export const FOOT = [["/permits", "Permit clock"], ["/five", "All five tools"], ["/about", "About"], ["/sources", "Sources"], ["/contact", "Contact"], ["/privacy", "Privacy"]] as const;
// The site-wide link preview card. scripts/make-og.mjs draws it from the data; bump v when it changes shape.
export const OG_IMAGE = { url: "https://megawatt.fun/og.png?v=3", width: 1200, height: 630, alt: "How long a Base Power home battery install takes in Austin, from permit application to a passed final inspection, for the city and by ZIP code. megawatt.fun by Adam Pang." };
export const FACTORY_POST = "https://www.basepowercompany.com/inside/building-the-software-behind-bases-factory";
