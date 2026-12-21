import { stageFromPhases } from "../../lib/derive";
import { TrialStatus, type Trial } from "../../lib/schema";

const UA = "are-ai-drugs-real-yet/1.0 (+https://github.com/gabrycina/are-ai-drugs-real-yet)";
const CTGOV = "https://clinicaltrials.gov/api/v2/studies";
const OPENFDA = "https://api.fda.gov/drug/drugsfda.json";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** GET JSON with polite pacing and retries on 429/5xx. Returns null on 404. */
async function getJson<T>(url: string, attempt = 0): Promise<T | null> {
  await sleep(250);
  let res: Response;
  try {
    res = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/json" }, signal: AbortSignal.timeout(30_000) });
  } catch (err) {
    if (attempt < 4) {
      await sleep(1000 * 2 ** attempt);
      return getJson<T>(url, attempt + 1);
    }
    throw err;
  }
  if (res.status === 404) return null;
  if ((res.status === 429 || res.status >= 500) && attempt < 4) {
    await sleep(2000 * 2 ** attempt);
    return getJson<T>(url, attempt + 1);
  }
  if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`);
  return (await res.json()) as T;
}

// ---------------------------------------------------------------- ClinicalTrials.gov

type DateStruct = { date?: string; type?: string } | undefined;
export type RawStudy = {
  protocolSection: {
    identificationModule: { nctId: string; briefTitle?: string; officialTitle?: string };
    statusModule: {
      overallStatus: string;
      startDateStruct?: DateStruct;
      primaryCompletionDateStruct?: DateStruct;
      studyFirstPostDateStruct?: DateStruct;
      lastUpdatePostDateStruct?: DateStruct;
    };
    sponsorCollaboratorsModule?: {
      leadSponsor?: { name: string };
      collaborators?: { name: string }[];
    };
    designModule?: {
      studyType?: string;
      phases?: string[];
      enrollmentInfo?: { count?: number; type?: string };
    };
    conditionsModule?: { conditions?: string[] };
    armsInterventionsModule?: {
      interventions?: { type?: string; name: string; otherNames?: string[] }[];
    };
  };
};

const FIELDS = [
  "protocolSection.identificationModule",
  "protocolSection.statusModule",
  "protocolSection.sponsorCollaboratorsModule",
  "protocolSection.designModule",
  "protocolSection.conditionsModule",
  "protocolSection.armsInterventionsModule.interventions",
].join(",");

type Page = { studies: RawStudy[]; nextPageToken?: string };

export async function ctgovByIds(ids: string[]): Promise<RawStudy[]> {
  const out: RawStudy[] = [];
  for (let i = 0; i < ids.length; i += 50) {
    const chunk = ids.slice(i, i + 50);
    const url = `${CTGOV}?filter.ids=${chunk.join(",")}&fields=${FIELDS}&pageSize=100`;
    const page = await getJson<Page>(url);
    if (page) out.push(...page.studies);
  }
  return out;
}

/** Sponsor/collaborator search. Results still need local alias matching. */
export const ctgovBySponsor = (term: string) => ctgovSearch(`query.spons=${encodeURIComponent(term)}`);

/** Drug-name search, used for assets whose trials are run by a partner. */
export const ctgovByIntervention = (names: string[]) =>
  ctgovSearch(`query.intr=${encodeURIComponent(names.map((n) => `"${n}"`).join(" OR "))}`);

async function ctgovSearch(query: string, maxPages = 10): Promise<RawStudy[]> {
  const out: RawStudy[] = [];
  let token: string | undefined;
  for (let p = 0; p < maxPages; p++) {
    const url =
      `${CTGOV}?${query}&fields=${FIELDS}&pageSize=100` +
      (token ? `&pageToken=${token}` : "");
    const page = await getJson<Page>(url);
    if (!page) break;
    out.push(...page.studies);
    token = page.nextPageToken;
    if (!token) break;
  }
  return out;
}

const isoDate = (d?: string) => (d && /^\d{4}-\d{2}(-\d{2})?$/.test(d) ? d : null);
const dateType = (s: DateStruct) =>
  s?.type === "ACTUAL" || s?.type === "ESTIMATED" ? (s.type as "ACTUAL" | "ESTIMATED") : null;

export function toTrial(s: RawStudy): Trial {
  const p = s.protocolSection;
  const phases = p.designModule?.phases ?? [];
  const status = TrialStatus.safeParse(p.statusModule.overallStatus);
  const enrollType = p.designModule?.enrollmentInfo?.type;
  return {
    nct_id: p.identificationModule.nctId,
    title: p.identificationModule.briefTitle ?? p.identificationModule.officialTitle ?? "",
    phases,
    stage: stageFromPhases(phases),
    overall_status: status.success ? status.data : "UNKNOWN",
    enrollment: p.designModule?.enrollmentInfo?.count ?? null,
    enrollment_type: enrollType === "ACTUAL" || enrollType === "ESTIMATED" ? enrollType : null,
    lead_sponsor: p.sponsorCollaboratorsModule?.leadSponsor?.name ?? "",
    collaborators: (p.sponsorCollaboratorsModule?.collaborators ?? []).map((c) => c.name),
    conditions: p.conditionsModule?.conditions ?? [],
    start_date: isoDate(p.statusModule.startDateStruct?.date),
    primary_completion_date: isoDate(p.statusModule.primaryCompletionDateStruct?.date),
    primary_completion_type: dateType(p.statusModule.primaryCompletionDateStruct),
    first_posted: isoDate(p.statusModule.studyFirstPostDateStruct?.date),
    last_update_posted: isoDate(p.statusModule.lastUpdatePostDateStruct?.date),
  };
}

// ---------------------------------------------------------------- openFDA

export type FdaApplication = {
  application_number: string;
  sponsor_name: string;
  submissions?: {
    submission_type: string;
    submission_status: string;
    submission_status_date: string;
  }[];
  openfda?: { brand_name?: string[]; generic_name?: string[]; substance_name?: string[] };
  products?: { brand_name?: string; active_ingredients?: { name: string }[] }[];
};
type FdaPage = { meta?: { last_updated?: string }; results: FdaApplication[] };

export let openFdaLastUpdated: string | null = null;

export async function openFdaSearch(search: string, limit = 25): Promise<FdaApplication[]> {
  const url = `${OPENFDA}?search=${encodeURIComponent(search)}&limit=${limit}`;
  const page = await getJson<FdaPage>(url);
  if (page?.meta?.last_updated) openFdaLastUpdated = page.meta.last_updated;
  return page?.results ?? [];
}

/** First original (ORIG) approval of an application, if any. */
export function originalApproval(app: FdaApplication): string | null {
  const orig = (app.submissions ?? [])
    .filter((s) => s.submission_type === "ORIG" && s.submission_status === "AP")
    .map((s) => s.submission_status_date)
    .sort()[0];
  if (!orig || !/^\d{8}$/.test(orig)) return null;
  return `${orig.slice(0, 4)}-${orig.slice(4, 6)}-${orig.slice(6, 8)}`;
}

export function fdaNames(app: FdaApplication): string[] {
  const names = [
    ...(app.openfda?.brand_name ?? []),
    ...(app.openfda?.generic_name ?? []),
    ...(app.openfda?.substance_name ?? []),
    ...(app.products ?? []).flatMap((p) => [
      p.brand_name ?? "",
      ...(p.active_ingredients ?? []).map((i) => i.name),
    ]),
  ];
  return [...new Set(names.filter(Boolean))];
}

export function fdaSourceUrl(applicationNumber: string): string {
  const num = applicationNumber.replace(/^\D+/, "");
  return `https://www.accessdata.fda.gov/scripts/cder/daf/index.cfm?event=overview.process&ApplNo=${num}`;
}
