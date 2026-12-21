import {
  STAGE_RANK,
  type Asset,
  type Company,
  type Stage,
  type Trial,
  type TrialStatus,
} from "./schema";

/**
 * Pure derivation rules shared by the sync script and the web app. Keeping
 * them in one place means the number on the page is computed exactly the way
 * the methodology page says it is.
 */

/** Map ClinicalTrials.gov v2 `phases` to our stage vocabulary. NA / Phase 4 have no stage. */
export function stageFromPhases(phases: string[]): Stage | null {
  const p = new Set(phases.map((x) => x.toUpperCase()));
  if (p.has("PHASE2") && p.has("PHASE3")) return "Phase 2/3";
  if (p.has("PHASE3")) return "Phase 3";
  if (p.has("PHASE1") && p.has("PHASE2")) return "Phase 1/2";
  if (p.has("PHASE2")) return "Phase 2";
  if (p.has("PHASE1") || p.has("EARLY_PHASE1")) return "Phase 1";
  return null;
}

/**
 * A trial only counts toward "stage reached" once it has actually started.
 * Withdrawn trials never enrolled; not-yet-recruiting trials have not started.
 */
export const STAGE_COUNTING_STATUSES: ReadonlySet<TrialStatus> = new Set<TrialStatus>([
  "RECRUITING",
  "ENROLLING_BY_INVITATION",
  "ACTIVE_NOT_RECRUITING",
  "COMPLETED",
  "SUSPENDED",
  "TERMINATED",
  "UNKNOWN",
]);

export function trialCounts(t: Trial): boolean {
  return t.stage !== null && STAGE_COUNTING_STATUSES.has(t.overall_status);
}

export function maxStage(stages: Stage[]): Stage {
  let best: Stage = "Preclinical";
  for (const s of stages) if (STAGE_RANK[s] > STAGE_RANK[best]) best = s;
  return best;
}

/** The trial that best represents the asset: most advanced, then most recently updated. */
export function leadTrial(trials: Trial[]): Trial | null {
  if (trials.length === 0) return null;
  const counted = trials.filter(trialCounts);
  const pool = counted.length ? counted : trials;
  return [...pool].sort((a, b) => {
    const r = STAGE_RANK[b.stage ?? "Preclinical"] - STAGE_RANK[a.stage ?? "Preclinical"];
    if (r !== 0) return r;
    return (b.last_update_posted ?? "").localeCompare(a.last_update_posted ?? "");
  })[0];
}

/** Asset stage: FDA approval > curated override > most advanced started trial. */
export function deriveAssetStage(a: Pick<Asset, "approval" | "stage_override" | "trials">): Stage {
  if (a.approval) return "Approved";
  if (a.stage_override) return a.stage_override.stage;
  return maxStage(a.trials.filter(trialCounts).map((t) => t.stage as Stage));
}

/** Company highest stage over its non-discontinued assets. No assets = Preclinical. */
export function deriveCompanyStage(assets: Pick<Asset, "stage">[]): Stage {
  if (assets.length === 0) return "Preclinical";
  const live = assets.filter((a) => a.stage !== "Discontinued");
  if (live.length === 0) return "Discontinued";
  return maxStage(live.map((a) => a.stage));
}

export type StageBucket =
  | "Preclinical"
  | "Early Trials (Ph 1–2)"
  | "Final Trial (Ph 3)"
  | "Approved"
  | "Discontinued";

export const STAGE_BUCKETS: StageBucket[] = [
  "Preclinical",
  "Early Trials (Ph 1–2)",
  "Final Trial (Ph 3)",
  "Approved",
  "Discontinued",
];

export function bucketOf(stage: Stage): StageBucket {
  switch (stage) {
    case "Preclinical":
      return "Preclinical";
    case "Phase 1":
    case "Phase 1/2":
    case "Phase 2":
      return "Early Trials (Ph 1–2)";
    case "Phase 2/3":
    case "Phase 3":
      return "Final Trial (Ph 3)";
    case "Approved":
      return "Approved";
    case "Discontinued":
      return "Discontinued";
  }
}

export function cohortOf(c: Pick<Company, "founded_year">): "≤2020" | "2021+" {
  return c.founded_year <= 2020 ? "≤2020" : "2021+";
}

/**
 * Illustrative industry reference timeline, measured from the start of a
 * discovery programme. These are round numbers used only for the optional
 * "pharma baseline" overlay; see /methodology for the caveats.
 */
export const BASELINE_MILESTONES: { stage: Stage; years: number }[] = [
  { stage: "Preclinical", years: 0 },
  { stage: "Phase 1", years: 4.5 },
  { stage: "Phase 2", years: 6 },
  { stage: "Phase 3", years: 8.5 },
  { stage: "Approved", years: 11.5 },
];

export function baselineStageAt(yearsElapsed: number): Stage {
  let s: Stage = "Preclinical";
  for (const m of BASELINE_MILESTONES) if (yearsElapsed >= m.years) s = m.stage;
  return s;
}

export function ctgovUrl(nct: string): string {
  return `https://clinicaltrials.gov/study/${nct}`;
}
