import { assets } from "./data";
import { reachedStage } from "./derive";
import type { Asset } from "./schema";

/** Lists people search for, each with its own page at /drugs/[slug]. */
export type Group = { slug: string; label: string; title: string; drugs: Asset[] };

const live = (a: Asset) => a.stage !== "Discontinued";
const at = (...stages: Asset["stage"][]) => (a: Asset) => stages.includes(a.stage);

const STAGES: [string, string, string, (a: Asset) => boolean][] = [
  ["approved", "Approved", "FDA-approved drugs from AI companies", at("Approved")],
  ["phase-3", "Phase 3", "AI drugs in Phase 3", at("Phase 3", "Phase 2/3")],
  ["phase-2", "Phase 2", "AI drugs in Phase 2", at("Phase 2")],
  ["phase-1", "Phase 1", "AI drugs in Phase 1", at("Phase 1", "Phase 1/2")],
  ["dropped", "Dropped", "AI drugs that were dropped", at("Discontinued")],
  ["designed-by-ai", "Designed by AI", "Drugs designed by generative AI", (a) => a.ai_attribution === "De Novo / Generative AI"],
];
const AREAS: [string, string, Asset["therapeutic_area"]][] = [
  ["cancer", "Cancer", "Oncology"],
  ["immunology", "Immune disease", "Immunology & Inflammation"],
  ["lung-disease", "Lung disease", "Fibrosis & Respiratory"],
  ["brain-and-nerves", "Brain and nerves", "Neurology & Psychiatry"],
  ["obesity-and-metabolism", "Obesity and metabolism", "Metabolic & Endocrine"],
  ["heart-and-kidney", "Heart and kidney", "Cardiovascular & Renal"],
  ["infections", "Infections", "Infectious Disease"],
  ["rare-disease", "Rare disease", "Rare & Genetic"],
];

export const stageGroups: Group[] = STAGES.map(([slug, label, title, test]) => ({ slug, label, title, drugs: assets.filter(test) }));
/** A page for one or two drugs would only repeat theirs. */
export const areaGroups: Group[] = AREAS.map(([slug, label, area]) => ({ slug, label, title: `AI drugs for ${label.toLowerCase()}`, drugs: assets.filter((a) => a.therapeutic_area === area) })).filter((g) => g.drugs.length >= 3);
export const groups = [...stageGroups, ...areaGroups];

/** Drugs still in development whose furthest started trial is in people. */
export const inTrials = assets.filter((a) => live(a) && a.stage !== "Approved" && reachedStage(a) !== "Preclinical");
