import type { MetadataRoute } from "next";
import { companies, sync } from "@/lib/data";
import { SITE } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/changelog", "/methodology", ...companies.map((c) => `/?company=${c.id}`)].map((p) => ({ url: `${SITE.url}${p}`, lastModified: sync.last_synced_at }));
}
