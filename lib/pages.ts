import { assets, changelog, companies, sync } from "./data";
import { groups } from "./groups";
import type { Asset } from "./schema";

/** When the wording or layout of these pages last changed. Raise it with a redesign. */
const REVISED = "2026-12-21";
const latest = (dates: (string | null | undefined)[]) => dates.reduce<string>((max, d) => (d && d.slice(0, 10) > max ? d.slice(0, 10) : max), REVISED);
const changed = (own: Asset[], events = changelog.filter((e) => own.some((a) => a.asset_id === e.asset_id))) =>
  latest([...own.flatMap((a) => a.trials.map((t) => t.last_update_posted)), ...events.map((e) => e.detected_at)]);

/** Every page worth finding, with the day its facts last changed. Not the day of the last sync: search engines stop trusting dates that always move. */
export const pages: { path: string; changed: string }[] = [
  { path: "/", changed: changed(assets) },
  { path: "/drugs", changed: changed(assets) },
  { path: "/answers", changed: changed(assets) },
  { path: "/changelog", changed: latest(changelog.map((e) => e.detected_at)) },
  { path: "/methodology", changed: REVISED },
  ...groups.map((g) => ({ path: `/drugs/${g.slug}`, changed: changed(g.drugs) })),
  ...companies.map((c) => ({ path: `/company/${c.id}`, changed: changed(assets.filter((a) => a.company_id === c.id), changelog.filter((e) => e.company_id === c.id)) })),
  ...assets.map((a) => ({ path: `/drug/${a.asset_id}`, changed: changed([a]) })),
].map((p) => ({ ...p, changed: p.changed > sync.last_synced_at.slice(0, 10) ? sync.last_synced_at.slice(0, 10) : p.changed }));
