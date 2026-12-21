import { z } from "zod";

/**
 * Single source of truth for every row in /data. The sync script, the
 * validator (npm run validate-data) and the web app all import these schemas,
 * so a row that renders is a row that passed validation.
 */

export const STAGES = [
  "Preclinical",
  "Phase 1",
  "Phase 1/2",
  "Phase 2",
  "Phase 2/3",
  "Phase 3",
  "Approved",
  "Discontinued",
] as const;
export const Stage = z.enum(STAGES);
export type Stage = z.infer<typeof Stage>;

/** Ordinal rank used for "highest stage" maths. Discontinued is handled separately. */
export const STAGE_RANK: Record<Stage, number> = {
  Preclinical: 0,
  "Phase 1": 1,
  "Phase 1/2": 2,
  "Phase 2": 3,
  "Phase 2/3": 4,
  "Phase 3": 5,
  Approved: 6,
  Discontinued: -1,
};

export const ATTRIBUTIONS = [
  "De Novo / Generative AI",
  "AI-Assisted / Physics+ML",
  "AI Target-ID / Repurposed",
  "In-Licensed / Acquired",
] as const;
export const Attribution = z.enum(ATTRIBUTIONS);
export type Attribution = z.infer<typeof Attribution>;

export const ATTRIBUTION_BASIS = ["Curated", "Provisional"] as const;
export const AttributionBasis = z.enum(ATTRIBUTION_BASIS);

export const MODALITIES = [
  "Small molecule",
  "Antibody/Protein",
  "RNA",
  "Peptide",
  "Multi",
] as const;
export const Modality = z.enum(MODALITIES);
export type Modality = z.infer<typeof Modality>;

export const COMPANY_STATUSES = [
  "Active",
  "Public",
  "Acquired",
  "Merged",
  "Shut Down",
] as const;
export const CompanyStatus = z.enum(COMPANY_STATUSES);

export const THERAPEUTIC_AREAS = [
  "Oncology",
  "Immunology & Inflammation",
  "Fibrosis & Respiratory",
  "Neurology & Psychiatry",
  "Metabolic & Endocrine",
  "Cardiovascular & Renal",
  "Infectious Disease",
  "Rare & Genetic",
  "Ophthalmology",
  "Dermatology",
  "Other",
] as const;
export const TherapeuticArea = z.enum(THERAPEUTIC_AREAS);

/** ClinicalTrials.gov v2 overallStatus values. */
export const TRIAL_STATUSES = [
  "NOT_YET_RECRUITING",
  "RECRUITING",
  "ENROLLING_BY_INVITATION",
  "ACTIVE_NOT_RECRUITING",
  "COMPLETED",
  "SUSPENDED",
  "TERMINATED",
  "WITHDRAWN",
  "UNKNOWN",
  "AVAILABLE",
  "NO_LONGER_AVAILABLE",
  "TEMPORARILY_NOT_AVAILABLE",
  "APPROVED_FOR_MARKETING",
  "WITHHELD",
] as const;
export const TrialStatus = z.enum(TRIAL_STATUSES);
export type TrialStatus = z.infer<typeof TrialStatus>;

const NCT = z.string().regex(/^NCT\d{8}$/, "must look like NCT01234567");
const IsoDate = z.string().regex(/^\d{4}-\d{2}(-\d{2})?$/, "YYYY-MM or YYYY-MM-DD");
const IsoDateTime = z.string().datetime({ offset: true });
const Url = z.string().url().refine((u) => u.startsWith("https://"), "must be https");
const Slug = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "kebab-case slug");

export const CompanySchema = z
  .object({
    id: Slug,
    name: z.string().min(1),
    founded_year: z.number().int().min(1980).max(2030),
    hq_country: z.string().min(2),
    status: CompanyStatus,
    ticker: z.string().nullable(),
    status_note: z.string().nullable(),
    total_funding_usd: z.number().positive().nullable(),
    funding_source_url: Url.nullable(),
    funding_as_of: IsoDate.nullable(),
    /** What the source actually says, e.g. "about $630M" or "venture funding only". */
    funding_note: z.string().nullable(),
    ai_modality_focus: Modality,
    highest_stage: Stage,
    website: Url,
    notes: z.string(),
    /** Normalized sponsor names used to match ClinicalTrials.gov records. "=x" means exact match only. */
    sponsor_aliases: z.array(z.string().min(2)).min(1),
    /** Applied to auto-discovered assets until a human curates them. */
    default_attribution: Attribution,
    /** NCT IDs a reviewer rejected as false matches; never re-proposed. */
    excluded_nct_ids: z.array(NCT),
  })
  .strict()
  .superRefine((c, ctx) => {
    if (c.total_funding_usd !== null && (!c.funding_source_url || !c.funding_as_of)) {
      ctx.addIssue({
        code: "custom",
        message: "total_funding_usd requires funding_source_url and funding_as_of (never guess)",
        path: ["total_funding_usd"],
      });
    }
    if (c.status === "Public" && !c.ticker) {
      ctx.addIssue({ code: "custom", message: "Public companies need a ticker", path: ["ticker"] });
    }
  });
export type Company = z.infer<typeof CompanySchema>;

export const TrialSchema = z
  .object({
    nct_id: NCT,
    title: z.string(),
    phases: z.array(z.string()),
    stage: Stage.nullable(),
    overall_status: TrialStatus,
    enrollment: z.number().int().nonnegative().nullable(),
    enrollment_type: z.enum(["ACTUAL", "ESTIMATED"]).nullable(),
    lead_sponsor: z.string(),
    collaborators: z.array(z.string()),
    conditions: z.array(z.string()),
    start_date: IsoDate.nullable(),
    primary_completion_date: IsoDate.nullable(),
    primary_completion_type: z.enum(["ACTUAL", "ESTIMATED"]).nullable(),
    first_posted: IsoDate.nullable(),
    last_update_posted: IsoDate.nullable(),
  })
  .strict();
export type Trial = z.infer<typeof TrialSchema>;

export const ApprovalSchema = z
  .object({
    application_number: z.string().regex(/^(NDA|BLA|ANDA)\d+$/),
    brand_name: z.string(),
    sponsor_name: z.string(),
    approval_date: IsoDate,
    source_url: Url,
  })
  .strict();

export const AssetSchema = z
  .object({
    asset_id: Slug,
    company_id: Slug,
    name: z.string().min(1),
    aliases: z.array(z.string()),
    indication: z.string(),
    therapeutic_area: TherapeuticArea,
    modality: Modality,
    stage: Stage,
    ai_attribution: Attribution,
    attribution_basis: AttributionBasis,
    nct_ids: z.array(NCT),
    trials: z.array(TrialSchema),
    trial_status: TrialStatus.nullable(),
    primary_completion_date: IsoDate.nullable(),
    partner: z.string().nullable(),
    verification_level: z.enum(["API-Verified", "Curated Receipt"]),
    source_urls: z.array(Url),
    last_verified_at: IsoDateTime,
    approval: ApprovalSchema.nullable(),
    /** Human-curated stage that the registry cannot express (e.g. Discontinued). Needs a receipt. */
    stage_override: z
      .object({ stage: Stage, reason: z.string().min(10), source_url: Url })
      .strict()
      .nullable(),
    notes: z.string(),
  })
  .strict()
  .superRefine((a, ctx) => {
    if (a.nct_ids.length === 0 && a.source_urls.length === 0) {
      ctx.addIssue({
        code: "custom",
        message: "every asset needs at least one valid nct_id or source_url",
        path: ["nct_ids"],
      });
    }
    const trialIds = a.trials.map((t) => t.nct_id).sort().join(",");
    if (trialIds !== [...a.nct_ids].sort().join(",")) {
      ctx.addIssue({ code: "custom", message: "trials[] must mirror nct_ids[]", path: ["trials"] });
    }
    if (a.stage === "Approved" && !a.approval && a.stage_override?.stage !== "Approved") {
      ctx.addIssue({ code: "custom", message: "Approved needs an FDA approval receipt", path: ["stage"] });
    }
  });
export type Asset = z.infer<typeof AssetSchema>;

export const CHANGE_TYPES = [
  "phase_change",
  "status_change",
  "completion_date_change",
  "trial_registered",
  "trial_completed",
  "trial_stopped",
  "approval",
  "highest_stage_change",
  "asset_added",
  "correction",
] as const;

export const ChangeEventSchema = z
  .object({
    id: z.string().min(6),
    date: IsoDate,
    detected_at: IsoDateTime,
    type: z.enum(CHANGE_TYPES),
    company_id: Slug,
    asset_id: Slug.nullable(),
    nct_id: NCT.nullable(),
    from: z.string().nullable(),
    to: z.string().nullable(),
    summary: z.string().min(5),
    source_url: Url,
    origin: z.enum(["sync", "seed-reconstruction", "manual"]),
  })
  .strict();
export type ChangeEvent = z.infer<typeof ChangeEventSchema>;

export const PendingItemSchema = z
  .object({
    key: z.string(),
    kind: z.enum(["ctgov_trial", "fda_application"]),
    company_id: Slug,
    match_reason: z.string(),
    nct_id: NCT.nullable(),
    application_number: z.string().nullable(),
    title: z.string(),
    sponsor: z.string(),
    collaborators: z.array(z.string()),
    phases: z.array(z.string()),
    status: z.string().nullable(),
    interventions: z.array(z.string()),
    first_seen: IsoDate,
    source_url: Url,
  })
  .strict();
export type PendingItem = z.infer<typeof PendingItemSchema>;

export const CompaniesFile = z.array(CompanySchema);
export const AssetsFile = z.array(AssetSchema);
export const ChangelogFile = z.array(ChangeEventSchema);
export const PendingFile = z
  .object({ generated_at: IsoDateTime, items: z.array(PendingItemSchema) })
  .strict();
export const SyncStateFile = z
  .object({
    last_synced_at: IsoDateTime,
    ctgov_records_checked: z.number().int(),
    fda_queries: z.number().int(),
    changes_detected: z.number().int(),
    openfda_last_updated: z.string().nullable(),
  })
  .strict();
export type SyncState = z.infer<typeof SyncStateFile>;

/** "Founded ≤2020" is the default cohort: six or more years of runway by 2026. */
export const COHORT_CUTOFF_YEAR = 2020;
