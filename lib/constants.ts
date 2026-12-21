/** Plain values shared with the browser. Kept apart from schema.ts so Zod never ships to visitors. */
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
export type Stage = (typeof STAGES)[number];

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

export const MODALITIES = [
  "Small molecule",
  "Antibody/Protein",
  "RNA",
  "Peptide",
  "Multi",
] as const;

/** "Founded ≤2020" is the default cohort: six or more years of runway by 2026. */
export const COHORT_CUTOFF_YEAR = 2020;
