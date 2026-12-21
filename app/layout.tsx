import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Source_Sans_3, Source_Serif_4 } from "next/font/google";
import Link from "next/link";
import { sync } from "@/lib/data";
import { SITE } from "@/lib/site";
import { stamp } from "@/lib/view";
import "./globals.css";

const sans = Source_Sans_3({ variable: "--font-source-sans", subsets: ["latin"] });
const serif = Source_Serif_4({ variable: "--font-source-serif", subsets: ["latin"] });
const mono = IBM_Plex_Mono({ variable: "--font-plex-mono", subsets: ["latin"], weight: ["400", "500"] });

export const viewport: Viewport = { themeColor: "#ffffff", colorScheme: "light" };
export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: SITE.name, template: `%s | ${SITE.name}` },
  description: SITE.description,
  robots: SITE.launched ? undefined : { index: false, follow: false },
  alternates: { types: { "application/rss+xml": "/feed.xml", "application/feed+json": "/feed.json" } },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable} ${mono.variable} antialiased`}>
      <body className="font-sans">
        {!SITE.launched && (
          <p className="bg-ink px-4 py-2 text-center text-sm text-white">
            Pre-launch preview. Company facts and AI attribution tags are still{" "}
            <a className="underline underline-offset-2" href={`${SITE.repo}/blob/main/NEEDS_REVIEW.md`}>under review</a>.
          </p>
        )}
        <header className="border-b border-rule">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-1 px-4 py-3 sm:px-6">
            <Link href="/" className="font-serif text-lg font-semibold">{SITE.name}</Link>
            <nav className="flex gap-5 text-[0.95rem]">
              <Link className="hover:text-link" href="/changelog">Clinical moves</Link>
              <Link className="hover:text-link" href="/methodology">Methodology</Link>
            </nav>
            <p className="text-sm text-muted md:ml-auto">
              Last synced via ClinicalTrials.gov API: <time className="num whitespace-nowrap" dateTime={sync.last_synced_at}>{stamp(sync.last_synced_at)}</time>
            </p>
          </div>
        </header>
        <main className="mx-auto max-w-7xl px-4 sm:px-6">{children}</main>
        <footer className="mt-20 border-t border-rule">
          <div className="mx-auto max-w-7xl space-y-2 px-4 py-8 text-sm text-muted sm:px-6">
            <p>
              Maintained by <a className="link" href={SITE.x}>{SITE.handle}</a>. Data <a className="link" href={SITE.licenseUrl}>{SITE.license}</a>, code MIT,{" "}
              <a className="link" href={SITE.repo}>source and full edit history on GitHub</a>.
            </p>
            <p>Trial data from ClinicalTrials.gov (U.S. National Library of Medicine). Approval data from openFDA. Neither endorses this site. Not medical or investment advice.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
