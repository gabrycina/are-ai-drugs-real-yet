import type { Metadata } from "next";
import { sync } from "./data";
import { SITE } from "./site";
import type { Row } from "./view";

export function trackerMetadata(r?: Row): Metadata {
  const title = r ? `${r.name}: ${r.stage}` : SITE.name;
  const description = r
    ? `${r.assets} tracked ${r.assets === 1 ? "drug" : "drugs"}, highest stage ${r.stage}. Every claim links to its source.`
    : SITE.description;
  const url = r ? `/company/${r.id}` : "/";
  // The version changes on every sync, so X and Slack refetch the card.
  const image = { url: `/api/og?v=${sync.last_synced_at.slice(0, 10)}${r ? `&company=${r.id}` : ""}`, width: 1200, height: 630, alt: title };
  return {
    title: r ? title : { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: SITE.name, type: "website", images: [image] },
    twitter: { card: "summary_large_image", title, description, creator: SITE.handle, images: [image] },
  };
}
