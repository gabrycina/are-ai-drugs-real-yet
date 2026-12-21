import { assets, changelog, companies, sync } from "@/lib/data";
import { SITE } from "@/lib/site";

export const dynamic = "force-static";
export const GET = () =>
  Response.json(
    { name: SITE.name, source: SITE.repo, license: SITE.license, license_url: SITE.licenseUrl, synced_at: sync.last_synced_at, companies, assets, changelog },
    { headers: { "Content-Disposition": `attachment; filename="ai-drugs-${sync.last_synced_at.slice(0, 10)}.json"` } },
  );
