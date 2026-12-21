import type { MetadataRoute } from "next";
import { pages } from "@/lib/pages";
import { SITE } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return pages.map((p) => ({ url: `${SITE.url}${p.path === "/" ? "" : p.path}`, lastModified: p.changed }));
}
