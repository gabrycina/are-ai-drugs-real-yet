import type { Modality } from "../../lib/schema";
import type { RawStudy } from "./apis";

const SUFFIXES = new Set([
  "inc", "ltd", "llc", "co", "corp", "corporation", "limited", "gmbh", "sa", "sas", "plc",
  "ag", "pte", "bv", "nv", "pty", "the", "lp", "srl", "spa", "kk", "ab", "as", "aps",
]);

/** Lowercase, strip diacritics and punctuation, drop legal suffixes. */
export function normalizeName(s: string): string {
  return s
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ")
    .filter((w) => w && !SUFFIXES.has(w))
    .join(" ");
}

/** "=x" matches the whole normalized name; otherwise a whole-word phrase match. */
export function matchesAlias(sponsor: string, aliases: string[]): boolean {
  const n = normalizeName(sponsor);
  if (!n) return false;
  return aliases.some((a) => {
    if (a.startsWith("=")) return n === normalizeName(a.slice(1));
    const phrase = normalizeName(a);
    return ` ${n} `.includes(` ${phrase} `);
  });
}

// ---------------------------------------------------------------- intervention -> asset

const DRUG_TYPES = new Set(["DRUG", "BIOLOGICAL", "GENETIC", "COMBINATION_PRODUCT"]);
const NOT_THE_ASSET =
  /^(placebo|vehicle)|standard of care|\bsoc\b|best supportive|saline|^matching|sham|comparator|investigator'?s choice|background therapy/i;
const CODE_LIKE = /\b[A-Za-z]{1,6}[- ]?\d{2,}[A-Za-z0-9_-]*\b/;
const PLACEBO_TAIL = /\s*(\bor\b|\band\b|\/|\bvs\.?|,)\s*(matching\s+)?placebo.*$/i;
const NOISE =
  /\b(tablets?|capsules?|injection|injectable|oral( solution| suspension)?|infusion|for injection|powder( for)?|nanosuspension|topical|cream|gel|solution|ointment|monotherapy|combination|sterile|low dose|high dose|single dose|multiple doses?|sad|mad|regimen \w+|dose( strength| level)? \w+|cohort \w+|part \w+|arm \w+|\d+(\.\d+)?\s?(%|mg\/kg|mg|mcg|µg|g|ml)|\/ ?ml|w\/w|iv|sc|subcutaneous|intravenous)\b/gi;

export function cleanDrugName(name: string): string {
  return name
    .replace(PLACEBO_TAIL, "")
    .replace(/\(.*?\)/g, " ")
    .replace(NOISE, " ")
    .replace(/%/g, " ")
    .replace(/\s+-\s+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^[,;:/-]+|[,;:/-]+$/g, "")
    .trim();
}

/** Prefer the development code ("ABS201") over surrounding words ("SAD Dose 1 - ABS201 Single Dose"). */
export function canonicalDrugName(name: string): string {
  const cleaned = cleanDrugName(name);
  const code = cleaned.match(CODE_LIKE)?.[0];
  return code ?? cleaned;
}

export function nameKey(name: string): string {
  return canonicalDrugName(name).toLowerCase().replace(/[^a-z0-9]/g, "");
}

export type PickedIntervention = { name: string; aliases: string[]; type: string };

/** Choose which intervention in a company-sponsored trial is the company's asset. */
export function pickIntervention(s: RawStudy): PickedIntervention | null {
  const all = (s.protocolSection.armsInterventionsModule?.interventions ?? [])
    .filter((i) => DRUG_TYPES.has((i.type ?? "").toUpperCase()))
    .map((i) => ({ ...i, name: i.name.replace(PLACEBO_TAIL, "").trim() }))
    .filter((i) => i.name && !NOT_THE_ASSET.test(i.name));
  if (all.length === 0) return null;
  const chosen = all.find((i) => CODE_LIKE.test(i.name)) ?? all[0];
  const name = canonicalDrugName(chosen.name) || chosen.name;
  const paren = [...chosen.name.matchAll(/\(([^)]+)\)/g)].map((m) => m[1]);
  const raw = [...(chosen.otherNames ?? []), ...paren, cleanDrugName(chosen.name)]
    .flatMap((a) => a.split(/,\s*/))
    .map(cleanDrugName);
  const aliases = [...new Set(raw)].filter(
    (a) => /[a-z]{2,}|[a-z]-?\d/i.test(a) && a.length >= 3 && nameKey(a) !== nameKey(name) && !NOT_THE_ASSET.test(a),
  );
  return { name, aliases, type: (chosen.type ?? "").toUpperCase() };
}

/** Company focus unless the name itself says otherwise. */
export function guessModality(names: string[], interventionType: string, fallback: Modality): Modality {
  const n = names.join(" ").toLowerCase();
  if (/mab\b|antibod|bispecific|\badc\b|fusion protein/.test(n)) return "Antibody/Protein";
  if (/sirna|antisense|\baso\b|mrna|siran\b/.test(n)) return "RNA";
  if (/peptide|tide\b/.test(n)) return "Peptide";
  if (/vaccine|vax/.test(n)) return "Multi";
  if (interventionType === "BIOLOGICAL" && fallback === "Small molecule") return "Antibody/Protein";
  return fallback;
}

const AREAS: [RegExp, string][] = [
  [/cancer|tumou?r|carcinoma|lymphoma|leuk(a)?emia|myeloma|neoplasm|glioma|glioblastoma|sarcoma|melanoma|oncolog|malignan|metasta|mesothelioma|myelodysplastic|cholangio/i, "Oncology"],
  [/fibrosis|ipf|pulmonary|lung disease|asthma|copd|respiratory|interstitial/i, "Fibrosis & Respiratory"],
  [/alzheimer|parkinson|als\b|amyotrophic|dementia|epilep|schizophren|depress|neuropath|huntington|multiple sclerosis|migraine|pain|psychiatr|autism|cognitive|neuro/i, "Neurology & Psychiatry"],
  [/obes|diabet|metabolic|nash|mash|steatohepatitis|lipid|cholesterol|weight|hypertriglycerid|insulin/i, "Metabolic & Endocrine"],
  [/arthritis|psoria|lupus|colitis|crohn|inflammatory bowel|atopic|dermatitis|autoimmun|inflamm|sjogren|vasculitis|ulcerative/i, "Immunology & Inflammation"],
  [/heart|cardi|hypertension|kidney|renal|atrial|thrombo|vascular|stroke/i, "Cardiovascular & Renal"],
  [/infect|covid|sars|viral|virus|bacteri|hiv|hepatitis b|influenza|fungal|tubercul|sepsis/i, "Infectious Disease"],
  [/rare|syndrome|dystroph|cerebral cavernous|genetic|hereditary|familial|deficiency/i, "Rare & Genetic"],
  [/retin|macular|ocular|eye|glaucoma|uveitis/i, "Ophthalmology"],
  [/skin|acne|alopecia|vitiligo|hidradenitis|eczema/i, "Dermatology"],
];

export function guessArea(conditions: string[], title: string): string {
  const text = `${conditions.join(" ; ")} ; ${title}`;
  for (const [re, area] of AREAS) if (re.test(text)) return area;
  return "Other";
}

export function slugify(s: string): string {
  return s
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "asset";
}
