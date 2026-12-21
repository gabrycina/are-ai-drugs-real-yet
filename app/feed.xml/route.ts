import { changelog, eventUrl, sync } from "@/lib/data";
import { SITE } from "@/lib/site";

export const dynamic = "force-static";
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const rfc = (d: string) => new Date(`${d.length === 7 ? `${d}-01` : d}T00:00:00Z`).toUTCString();

export function GET() {
  const items = changelog.slice(0, 100).map(
    (e) => `<item><title>${esc(e.summary)}</title><link>${eventUrl(e)}</link><guid isPermaLink="false">${e.id}</guid><pubDate>${rfc(e.date)}</pubDate><category>${e.type}</category><description>${esc(`${e.summary}. Source: ${e.source_url}`)}</description></item>`,
  );
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${esc(SITE.name)}: Clinical moves</title><link>${SITE.url}/changelog</link><atom:link href="${SITE.url}/feed.xml" rel="self" type="application/rss+xml"/><description>${esc(SITE.description)}</description><lastBuildDate>${new Date(sync.last_synced_at).toUTCString()}</lastBuildDate>
${items.join("\n")}
</channel></rss>`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
