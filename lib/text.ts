import { STAGE_RANK } from "./constants";
import { reachedStage } from "./derive";
import type { Asset, Company } from "./schema";
import { day, leadAsset } from "./view";

/** Plain sentences built from the data, so a page's words can never disagree with its figures. */
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const shortName = (a: Asset) => a.name.replace(/ \(.*/, "");
export const byStage = (a: Asset, b: Asset) => STAGE_RANK[b.stage] - STAGE_RANK[a.stage] || a.name.localeCompare(b.name, "en");

/** Other names, without those already in the title. */
export const otherNames = (a: Asset) => a.aliases.filter((x) => !a.name.toLowerCase().includes(x.toLowerCase()));

const forDisease = (a: Asset) => (a.indication.startsWith("No disease") ? "" : ` for ${a.indication}`);
const place = (country: string) => (country.startsWith("United") ? `the ${country}` : country);

export function companyIntro(c: Company, own: Asset[]): string {
  const past = ["Acquired", "Merged", "Shut Down"].includes(c.status);
  const who = `${c.name} ${past ? "was" : "is"} an AI-first drug company in ${place(c.hq_country)}, founded in ${c.founded_year}.`;
  if (!own.length) return `${who} It has no drug trial registered on ClinicalTrials.gov.`;
  const count = `${past ? "It developed" : "It has"} ${plural(own.length, "tracked drug")}`;
  const lead = leadAsset(own)!;
  if (lead.stage === "Discontinued") return `${who} ${count}, ${own.length === 1 ? "since dropped" : "all since dropped"}.`;
  return `${who} ${count}. ${own.length === 1 ? "It is" : "The most advanced is"} ${lead.name}${forDisease(lead)}, ${stagePhrase(lead)}.`;
}

function stagePhrase(a: Asset): string {
  if (a.stage === "Approved") return "approved by the FDA";
  if (a.stage === "Preclinical") return "with no trial started yet";
  return `in ${a.stage}`;
}

const KIND: Record<Asset["modality"], string> = { "Small molecule": "a small-molecule drug", "Antibody/Protein": "an antibody or protein drug", RNA: "an RNA drug", Peptide: "a peptide drug", Multi: "a drug" };

export function drugIntro(a: Asset, c: Company): string {
  const what = `${a.name} is ${KIND[a.modality]} from ${c.name}${forDisease(a)}.`;
  if (a.approval) return `${what} The FDA approved it on ${day(a.approval.approval_date)}.`;
  if (a.stage === "Discontinued") return `${what} It was dropped after reaching ${reachedStage(a)}.`;
  if (a.stage === "Preclinical") return `${what} No trial of it has started yet.`;
  return `${what} The furthest trial it has started is ${a.stage}.`;
}

export const ROLE: Record<Asset["ai_attribution"], string> = {
  "De Novo / Generative AI": "A generative AI model proposed the molecule.",
  "AI-Assisted / Physics+ML": "People designed the molecule with help from simulation or machine learning.",
  "AI Target-ID / Repurposed": "AI chose the target, disease or patients. People found the molecule.",
  "In-Licensed / Acquired": "The molecule came from another organisation.",
};
