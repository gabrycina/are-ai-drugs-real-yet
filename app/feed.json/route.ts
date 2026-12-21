import { changelog } from "@/lib/data";
import { SITE } from "@/lib/site";

export const dynamic = "force-static";
export const GET = () =>
  Response.json(
    {
      version: "https://jsonfeed.org/version/1.1",
      title: `${SITE.name}: Clinical moves`,
      home_page_url: `${SITE.url}/changelog`,
      feed_url: `${SITE.url}/feed.json`,
      items: changelog.slice(0, 100).map((e) => ({
        id: e.id, url: `${SITE.url}/?company=${e.company_id}`, external_url: e.source_url, title: e.summary,
        content_text: `${e.summary}. Receipt: ${e.source_url}`,
        date_published: `${e.date.length === 7 ? `${e.date}-01` : e.date}T00:00:00Z`, tags: [e.type], _event: e,
      })),
    },
    { headers: { "Content-Type": "application/feed+json; charset=utf-8" } },
  );
