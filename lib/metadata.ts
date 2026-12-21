import type { Metadata } from "next";
import { sync } from "./data";
import { SITE } from "./site";

/** `card` picks the share image: "company=x", "drug=x", or the site's own. */
export function pageMetadata({ title, description, path, card, absolute = false }: { title: string; description: string; path: string; card?: string; absolute?: boolean }): Metadata {
  // The version changes with the data, so X and Slack refetch the card.
  const image = { url: `/api/og?v=${sync.last_synced_at.slice(0, 10)}${card ? `&${card}` : ""}`, width: 1200, height: 630, alt: title };
  return {
    title: absolute ? { absolute: title } : title,
    description,
    alternates: { canonical: path, types: { "application/rss+xml": "/feed.xml", "application/feed+json": "/feed.json" } },
    openGraph: { title, description, url: path, siteName: SITE.name, type: "website", images: [image] },
    twitter: { card: "summary_large_image", title, description, creator: SITE.handle, images: [image] },
  };
}
