import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import Footer from "@/components/Footer";
import Header from "@/components/Header";
import { getSite } from "@/lib/data";
import { iconsFor } from "@/lib/icons";
import { themeScript } from "@/lib/theme-script";
import { SITE_URL } from "@/lib/types";
import "./globals.css";

// Both fonts are SIL Open Font License, self-hosted from the npm packages.
const mono = localFont({ src: "../../node_modules/@fontsource-variable/martian-mono/files/martian-mono-latin-standard-normal.woff2", weight: "100 800", variable: "--font-mono", declarations: [{ prop: "font-stretch", value: "75% 112.5%" }], display: "swap" });
const sans = localFont({ src: [
  { path: "../../node_modules/@fontsource-variable/hanken-grotesk/files/hanken-grotesk-latin-wght-normal.woff2", style: "normal" },
  { path: "../../node_modules/@fontsource-variable/hanken-grotesk/files/hanken-grotesk-latin-wght-italic.woff2", style: "italic" },
], weight: "100 900", variable: "--font-sans", display: "swap" });

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSite();
  return {
    metadataBase: new URL(SITE_URL), title: { default: s.name, template: `%s | ${s.name}` }, description: s.description,
    alternates: { canonical: "./", types: { "application/rss+xml": "/feed.xml" } }, openGraph: { siteName: s.name, type: "website" }, twitter: { card: "summary_large_image" },
  };
}
export const viewport: Viewport = { colorScheme: "light dark" };

export default async function Layout({ children }: { children: React.ReactNode }) {
  const s = await getSite();
  const person = JSON.stringify({
    "@context": "https://schema.org", "@type": "Person", name: s.name, url: SITE_URL, email: `mailto:${s.email}`, description: s.description,
    affiliation: { "@type": "CollegeOrUniversity", name: "Brown University" }, sameAs: s.links.map((l) => l.href),
  }).replace(/</g, "\\u003c");
  return (
    <html lang="en" data-theme="light" data-scroll-behavior="smooth" className={`${mono.variable} ${sans.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: person }} />
      </head>
      <body>
        <a className="skip" href="#main" data-print-hide>Skip to content</a>
        <Header name={s.name} resume={s.resume} />
        <main id="main" tabIndex={-1}>{children}</main>
        <Footer email={s.email} links={s.links} icons={iconsFor(s.links.map((l) => l.label))} motto={s.motto} cmd={s.commands.find((c) => c.section === "hello")?.text} />
      </body>
    </html>
  );
}
