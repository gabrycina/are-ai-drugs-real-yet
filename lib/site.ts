/** Everything you might want to change without touching components. */
export const SITE = {
  name: "Are AI Drugs Real Yet?",
  description:
    "The clinical progress of AI-first drug discovery companies, checked daily against ClinicalTrials.gov and openFDA. Every row links to its source.",
  url:
    process.env.NEXT_PUBLIC_SITE_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : "http://localhost:3000"),
  repo: "https://github.com/gabrycina/are-ai-drugs-real-yet",
  x: "https://x.com/gabrycina",
  handle: "@gabrycina",
  license: "CC BY 4.0",
  licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
  /** Flip to true after working through NEEDS_REVIEW.md: removes the banner and lets search engines index. */
  launched: false,
};

export type Cohort = "all" | "le2020" | "ge2021";
export const DEFAULT_COHORT: Cohort = "all";
export const COHORTS: { id: Cohort; label: string }[] = [
  { id: "all", label: "All" },
  { id: "le2020", label: "Founded ≤2020" },
  { id: "ge2021", label: "2021+" },
];

export function disputeUrl(company: string): string {
  const q = new URLSearchParams({ template: "receipt.yml", title: `[Receipt] ${company}`, company });
  return `${SITE.repo}/issues/new?${q}`;
}
