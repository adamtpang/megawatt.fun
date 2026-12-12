import type { Metadata } from "next";
import { Geist_Mono, Instrument_Sans } from "next/font/google";
import "./globals.css";

import { OG_IMAGE } from "@/lib/site";

// Instrument Sans (OFL) stands in for Base's commercial typeface, PP Neue Montreal, which is not shipped.
const sans = Instrument_Sans({ variable: "--font-instrument", subsets: ["latin"], weight: ["400", "500", "600"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL("https://megawatt.fun"),
  title: { default: "megawatt.fun: five things that slow down a home battery company", template: "%s · megawatt.fun" },
  description: "Five working tools, built from public data, for five things that slow a home battery company like Base Power down. Independent. Built by Adam Pang.",
  openGraph: { siteName: "megawatt.fun", type: "website", images: [OG_IMAGE] },
  twitter: { card: "summary_large_image", images: [OG_IMAGE.url] },
  // The mark is drawn in public/icon.svg. The .ico (16, 32, 48) is the fallback for browsers that do not take an SVG.
  icons: { icon: [{ url: "/favicon.ico?v=2", sizes: "48x48" }, { url: "/icon.svg?v=2", type: "image/svg+xml", sizes: "any" }], apple: [{ url: "/apple-touch-icon.png?v=2", sizes: "180x180" }] },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-background text-foreground">{children}</body>
    </html>
  );
}
