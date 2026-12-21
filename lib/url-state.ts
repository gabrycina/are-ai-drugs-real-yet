import { ATTRIBUTIONS, MODALITIES } from "./constants";
import { STAGE_BUCKETS } from "./derive";
import { COHORTS, DEFAULT_COHORT, type Cohort } from "./site";

/**
 * The table's whole state lives in the query string and nowhere else, so any
 * view can be refreshed, bookmarked or shared, and Back always works.
 */
export const SORT_KEYS = ["name", "stage", "assets", "founded", "funding"] as const;
export type SortKey = (typeof SORT_KEYS)[number];

export const DEFAULT_VIEW = {
  cohort: DEFAULT_COHORT as Cohort,
  baseline: "" as "" | "1",
  q: "",
  stage: "",
  role: "",
  modality: "",
  owner: "",
  sort: "stage" as SortKey,
  dir: "desc" as "asc" | "desc",
};
export type View = typeof DEFAULT_VIEW;

/** Links to a filtered table skip the film. Campaign tags added by whoever shared the link do not. */
export const VIEW_LINK = new RegExp(`[?&](${Object.keys(DEFAULT_VIEW).join("|")})=`);

const ALLOWED: Record<Exclude<keyof View, "q">, readonly string[]> = {
  cohort: COHORTS.map((c) => c.id),
  baseline: ["1"],
  stage: STAGE_BUCKETS,
  role: ATTRIBUTIONS,
  modality: MODALITIES,
  owner: ["public", "private"],
  sort: SORT_KEYS,
  dir: ["asc", "desc"],
};

/** Unknown or misspelt values fall back to the default instead of breaking the page. */
export function parseView(search: string): View {
  const p = new URLSearchParams(search);
  const view: Record<string, string> = { ...DEFAULT_VIEW, q: p.get("q") ?? "" };
  for (const [key, allowed] of Object.entries(ALLOWED)) {
    const v = p.get(key);
    if (v !== null && allowed.includes(v)) view[key] = v;
  }
  return view as View;
}

/** Defaults are left out to keep links short. */
export function viewUrl(view: View, path = "/"): string {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(view)) if (v !== DEFAULT_VIEW[k as keyof View]) p.set(k, v);
  const s = p.toString();
  return s ? `${path}?${s}` : path;
}
