import type { Metadata } from "next";
import { Geist_Mono, Instrument_Sans } from "next/font/google";
import "./globals.css";

// Instrument Sans (OFL) stands in for Base's commercial typeface, PP Neue Montreal, which is not shipped.
const sans = Instrument_Sans({ variable: "--font-instrument", subsets: ["latin"], weight: ["400", "500", "600"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

const IMAGE = "https://megawatt.fun/og.png?v=3";
export const metadata: Metadata = {
  metadataBase: new URL("https://megawatt.fun"),
  title: { default: "megawatt.fun: five things that slow down a home battery company", template: "%s · megawatt.fun" },
  description: "Five working tools, built from public data, for five things that slow a home battery company like Base Power down. Independent. Built by Adam Pang.",
  openGraph: { siteName: "megawatt.fun", type: "website", images: [{ url: IMAGE, width: 1200, height: 630, alt: "How long a Base Power home battery install takes in Austin, from permit application to a passed final inspection, for the city and by ZIP code. megawatt.fun by Adam Pang." }] },
  twitter: { card: "summary_large_image", images: [IMAGE] },
  icons: { icon: "/favicon.ico", apple: "/apple-touch-icon.png" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-background text-foreground">{children}</body>
    </html>
  );
}
