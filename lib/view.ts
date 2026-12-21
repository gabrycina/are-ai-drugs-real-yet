import { COHORT_CUTOFF_YEAR, STAGE_RANK, type Stage } from "./constants";
import { STAGE_BUCKETS, bucketOf, maxStage, type StageBucket } from "./derive";
import type { Asset, Company } from "./schema";
import type { Cohort } from "./site";
import type { SortKey, View } from "./url-state";

/** One table row: everything the list needs and nothing else. Trial records stay on the company page. */
export type Row = {
  id: string;
  name: string;
  founded: number;
  country: string;
  status: string;
  listed: boolean;
  stage: Stage;
  lead: { name: string; indication: string; partner: string | null } | null;
  assets: number;
  trials: number;
  funding: number | null;
  fundingUrl: string | null;
  roles: string[];
  modalities: string[];
  approved: number;
  generativeApproved: number;
  search: string;
};

export const statusLabel = (c: Pick<Company, "status" | "ticker">) =>
  c.ticker ?? (c.status === "Active" ? "private" : c.status.toLowerCase());

export function toRow(c: Company, assets: Asset[]): Row {
  const own = assets.filter((a) => a.company_id === c.id);
  const lead = leadAsset(own);
  const approved = own.filter((a) => a.stage === "Approved");
  return {
    id: c.id,
    name: c.name,
    founded: c.founded_year,
    country: c.hq_country,
    status: statusLabel(c),
    listed: c.status === "Public",
    stage: c.highest_stage,
    lead: lead ? { name: lead.name, indication: lead.indication, partner: lead.partner } : null,
    assets: own.length,
    trials: own.reduce((n, a) => n + a.nct_ids.length, 0),
    funding: c.total_funding_usd,
    fundingUrl: c.funding_source_url,
    roles: [...new Set(own.map((a) => a.ai_attribution))],
    modalities: [...new Set([c.ai_modality_focus, ...own.map((a) => a.modality)])],
    approved: approved.length,
    generativeApproved: approved.filter((a) => a.ai_attribution === "De Novo / Generative AI").length,
    search: fold([c.name, c.ticker, c.hq_country, ...own.flatMap((a) => [a.name, ...a.aliases, a.indication, a.therapeutic_area, a.partner, ...a.nct_ids])]
      .filter(Boolean).join(" ")),
  };
}

/** "Schrödinger" and "schrodinger" must find each other. */
export const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export const inCohort = (r: Row, cohort: Cohort) =>
  cohort === "all" || (cohort === "le2020") === (r.founded <= COHORT_CUTOFF_YEAR);

export function summarize(rows: Row[]) {
  const sum = (f: (r: Row) => number) => rows.reduce((n, r) => n + f(r), 0);
  return {
    companies: rows.length,
    capital: sum((r) => r.funding ?? 0),
    funded: rows.filter((r) => r.funding !== null).length,
    approved: sum((r) => r.approved),
    generativeApproved: sum((r) => r.generativeApproved),
    stages: Object.fromEntries(
      STAGE_BUCKETS.map((b) => [b, rows.filter((r) => bucketOf(r.stage) === b).length]),
    ) as Record<StageBucket, number>,
  };
}

const SORT_VALUE: Record<SortKey, (r: Row) => string | number | null> = {
  name: (r) => r.name.toLowerCase(),
  stage: (r) => STAGE_RANK[r.stage],
  assets: (r) => r.assets,
  founded: (r) => r.founded,
  funding: (r) => r.funding,
};

export function selectRows(rows: Row[], v: View): Row[] {
  const needles = fold(v.q).split(/\s+/);
  const value = SORT_VALUE[v.sort];
  return rows
    .filter(
      (r) =>
        inCohort(r, v.cohort) &&
        needles.every((n) => r.search.includes(n)) &&
        (!v.stage || bucketOf(r.stage) === v.stage) &&
        (!v.role || r.roles.includes(v.role)) &&
        (!v.modality || r.modalities.includes(v.modality)) &&
        (!v.owner || (v.owner === "public") === r.listed),
    )
    .sort((a, b) => {
      const x = value(a), y = value(b);
      if (x === y) return a.name.localeCompare(b.name, "en");
      if (x === null) return 1; // unknown funding always sorts last
      if (y === null) return -1;
      return (x < y ? -1 : 1) * (v.dir === "desc" ? -1 : 1);
    });
}

/** The asset shown in the table row: most advanced live programme. */
export function leadAsset(assets: Asset[]): Asset | undefined {
  const live = assets.filter((a) => a.stage !== "Discontinued");
  const top = maxStage(live.map((a) => a.stage));
  return live.find((a) => a.stage === top) ?? assets[0];
}

/** "One approved drug. None from generative AI." Follows the attribution tags, so it updates itself. */
export function headline(approved: number, generative: number): string[] {
  const word = (n: number) => ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"][n] ?? String(n);
  if (approved === 0) return ["No approved drugs yet."];
  const tail = generative === 0 ? "None" : generative === approved ? (approved === 1 ? "It came" : "All") : word(generative);
  return [`${word(approved)} approved ${approved === 1 ? "drug" : "drugs"}.`, `${tail} from generative AI.`];
}

export function usd(n: number): string {
  return n >= 999.5e6 ? `$${(n / 1e9).toFixed(1).replace(/\.0$/, "")}B` : `$${Math.round(n / 1e6)}M`;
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
