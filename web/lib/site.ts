// The site's own facts, in one place: the five tools, the byline and the independence line.
export const TOOLS = [
  { href: "/markets", nav: "Markets" },
  { href: "/utilities", nav: "Utilities" },
  { href: "/supplychain", nav: "Supply chain" },
  { href: "/financing", nav: "Financing" },
  { href: "/permits", nav: "Onboarding" },
] as const;

export const AUTHOR = { name: "Adam Pang", url: "https://github.com/adamtpang" };
export const REPO = "https://github.com/adamtpang/megawatt.fun";
export const INDEPENDENT = "Independent project. Not affiliated with or endorsed by Base Power.";

// megawatt.fun is one thing since 2026-12-01: the field line. The five earlier tools sit behind "Other tools".
export const NAV = [
  { href: "/", nav: "ZIP codes" },
  { href: "/permits", nav: "Permit clock" },
  { href: "/five", nav: "Other tools" },
  { href: "/about", nav: "About" },
] as const;
// The site-wide link preview card. scripts/make-og.mjs draws it from the data; bump v when it changes shape.
export const OG_IMAGE = { url: "https://megawatt.fun/og.png?v=3", width: 1200, height: 630, alt: "How long a Base Power home battery install takes in Austin, from permit application to a passed final inspection, for the city and by ZIP code. megawatt.fun by Adam Pang." };
export const FACTORY_POST = "https://www.basepowercompany.com/inside/building-the-software-behind-bases-factory";
