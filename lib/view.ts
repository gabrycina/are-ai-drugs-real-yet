import { STAGE_BUCKETS, bucketOf, maxStage, type StageBucket } from "./derive";
import { COHORT_CUTOFF_YEAR, type Asset, type Company } from "./schema";
import type { Cohort } from "./site";

export const inCohort = (c: Company, cohort: Cohort) =>
  cohort === "all" || (cohort === "le2020") === (c.founded_year <= COHORT_CUTOFF_YEAR);

export function summarize(companies: Company[], assets: Asset[]) {
  const ids = new Set(companies.map((c) => c.id));
  const own = assets.filter((a) => ids.has(a.company_id));
  const count = (stages: Company["highest_stage"][]) =>
    Object.fromEntries(
      STAGE_BUCKETS.map((b) => [b, stages.filter((s) => bucketOf(s) === b).length]),
    ) as Record<StageBucket, number>;
  const funded = companies.filter((c) => c.total_funding_usd !== null);
  const approved = own.filter((a) => a.stage === "Approved");
  return {
    companies: companies.length,
    assets: own.length,
    trials: own.reduce((n, a) => n + a.nct_ids.length, 0),
    capital: funded.reduce((n, c) => n + (c.total_funding_usd ?? 0), 0),
    funded: funded.length,
    companyStages: count(companies.map((c) => c.highest_stage)),
    assetStages: count(own.map((a) => a.stage)),
    approved: approved.length,
    generativeApproved: approved.filter((a) => a.ai_attribution === "De Novo / Generative AI").length,
  };
}

/** The asset shown in the table row: most advanced live programme. */
export function leadAsset(assets: Asset[]): Asset | undefined {
  const live = assets.filter((a) => a.stage !== "Discontinued");
  const top = maxStage(live.map((a) => a.stage));
  return live.find((a) => a.stage === top) ?? assets[0];
}

export function usd(n: number): string {
  if (n >= 1e9) return `$${(n / 1e9).toFixed(n >= 1e10 ? 0 : 1).replace(/\.0$/, "")}B`;
  return `$${Math.round(n / 1e6)}M`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** Locale-free so server and browser always render the same text. */
export function day(iso: string | null): string {
  if (!iso) return "Not stated";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d ? `${Number(d)} ` : ""}${MONTHS[Number(m) - 1]} ${y}`;
}
export const stamp = (iso: string) => `${day(iso)}, ${iso.slice(11, 16)} UTC`;
export const words = (s: string) => {
  const t = s.replace(/_/g, " ").toLowerCase();
  return t[0].toUpperCase() + t.slice(1);
};
