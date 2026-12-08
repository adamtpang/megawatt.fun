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
export const FACTORY_POST = "https://www.basepowercompany.com/inside/building-the-software-behind-bases-factory";
