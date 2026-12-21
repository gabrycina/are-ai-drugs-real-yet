import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { sync } from "@/lib/data";
import { SITE } from "@/lib/site";
import { VIEW_LINK } from "@/lib/url-state";
import { stamp } from "@/lib/view";
import "./fonts.css";
import "./globals.css";

const PRELOAD = ["plex-mono-core.89ff467b.woff2", "source-sans-core.4b333ee8.woff2", "instrument-sans-core.e57a23cb.woff2"];

export const viewport: Viewport = { themeColor: "#fdfefe", colorScheme: "light" };
export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: { default: SITE.name, template: `%s | ${SITE.name}` },
  description: SITE.description,
  robots: SITE.launched ? undefined : { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="antialiased" suppressHydrationWarning>
      <head>
        {/* A shared view (/?stage=...) opens on the data. Set before the first paint, so nothing moves. */}
        <script dangerouslySetInnerHTML={{ __html: `if(${VIEW_LINK}.test(location.search))document.documentElement.dataset.direct=''` }} />
        {PRELOAD.map((f) => <link key={f} rel="preload" href={`/fonts/${f}`} as="font" type="font/woff2" crossOrigin="anonymous" />)}
      </head>
      <body className="font-sans">
        <div className="site-top">
        {!SITE.launched && (
          <p className="relative z-1 bg-ink px-4 py-2 text-center text-sm text-paper">
            Pre-launch preview. <a className="underline underline-offset-2" href={`${SITE.repo}/blob/main/NEEDS_REVIEW.md`}>Data under review</a>
          </p>
        )}
        <header className="site-header border-b border-rule">
          <div className="mx-auto flex max-w-7xl items-center gap-x-6 px-4 py-2 sm:px-6">
            <Link href="/" className="site-name tap font-display text-lg font-medium max-sm:hidden">{SITE.name}</Link>
            <nav className="flex gap-x-6 whitespace-nowrap max-sm:w-full max-sm:gap-x-3 max-sm:justify-between">
              <Link className="tap hover:text-link" href="/#companies">Companies</Link>
              <Link className="tap hover:text-link" href="/drugs">Drugs</Link>
              <Link className="tap hover:text-link" href="/changelog"><span className="max-[374px]:hidden">Clinical moves</span><span className="min-[375px]:hidden">Moves</span></Link>
              <Link className="tap hover:text-link" href="/methodology">Methodology</Link>
            </nav>
            <p className="ml-auto py-2 text-sm text-muted max-lg:hidden">
              <span className="mr-1">Last synced via ClinicalTrials.gov API</span> <time className="num whitespace-nowrap" dateTime={sync.last_synced_at}>{stamp(sync.last_synced_at)}</time>
            </p>
          </div>
        </header>
        </div>
        <main>{children}</main>
        <footer className="mt-16 border-t border-rule">
          <div className="mx-auto max-w-7xl px-4 py-6 text-sm text-muted sm:px-6">
            <p className="flex flex-wrap gap-x-6">
              <Link className="link tap sm:hidden" href="/">{SITE.name}</Link>
              <Link className="link tap" href="/answers">Short answers</Link>
              <a className="link tap" href={SITE.x}>{SITE.handle}</a>
              <a className="link tap" href={SITE.repo}>Source and edit history</a>
              <a className="link tap" href={SITE.licenseUrl}>Data {SITE.license}</a>
              <Link className="link tap" href="/methodology#cite">Cite</Link>
            </p>
            <p>Data from ClinicalTrials.gov and openFDA, which do not endorse this site. Not medical or investment advice.</p>
          </div>
        </footer>
      </body>
    </html>
  );
}
