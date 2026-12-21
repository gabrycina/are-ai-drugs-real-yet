import { createHash } from "node:crypto";
import { ctgovUrl, deriveAssetStage, deriveCompanyStage, leadTrial } from "../../lib/derive";
import type { Stage } from "../../lib/constants";
import type { Asset, ChangeEvent, Company } from "../../lib/schema";

export type NewEvent = Omit<ChangeEvent, "id" | "detected_at">;
export type StageChange = { company: Company; asset: Asset | null; from: Stage; to: Stage };

/** The same change always gets the same id, so running twice never records it twice. */
export const eventId = (e: NewEvent) =>
  createHash("sha1")
    .update([e.type, e.company_id, e.asset_id, e.nct_id, e.date, e.from, e.to].join("|"))
    .digest("hex")
    .slice(0, 12);

/**
 * Recomputes every derived field in place and returns what moved. Sync and
 * curate both go through here, so a stage can never change without the caller
 * being handed the change to record.
 */
export function recomputeStages(companies: Company[], assets: Asset[]): StageChange[] {
  const changes: StageChange[] = [];
  for (const company of companies) {
    const own = assets.filter((a) => a.company_id === company.id);
    for (const a of own) {
      const from = a.stage;
      a.stage = deriveAssetStage(a);
      const lead = leadTrial(a.trials);
      a.trial_status = lead?.overall_status ?? null;
      a.primary_completion_date = lead?.primary_completion_date ?? null;
      a.source_urls = [...new Set([...a.source_urls, ...a.nct_ids.map(ctgovUrl)])];
      if (from !== a.stage) changes.push({ company, asset: a, from, to: a.stage });
    }
    const from = company.highest_stage;
    company.highest_stage = deriveCompanyStage(own);
    if (from !== company.highest_stage) changes.push({ company, asset: null, from, to: company.highest_stage });
  }
  return changes;
}
