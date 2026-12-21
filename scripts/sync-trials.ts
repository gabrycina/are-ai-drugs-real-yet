/**
 * Daily sync: ClinicalTrials.gov v2 + openFDA -> /data.
 *
 *   npm run sync-trials                 # daily mode (what GitHub Actions runs)
 *   npm run sync-trials -- --report     # also regenerate NEEDS_REVIEW.md
 *   npm run sync-trials -- --dry-run    # fetch and diff, write nothing
 *
 * Rules (see /methodology):
 * - Tracked trials (nct_ids already in assets.json) are refreshed and diffed
 *   deterministically; every change becomes a changelog event.
 * - New registry matches are never written to assets.json. They
 *   go to data/pending-discoveries.json for a human to accept or reject.
 * - An FDA approval is attached to an asset only when an openFDA application
 *   with an original approval lists the asset's exact name as generic,
 *   substance or brand name.
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import {
  ctgovByIds,
  ctgovByIntervention,
  ctgovBySponsor,
  fdaNames,
  fdaSourceUrl,
  openFdaLastUpdated,
  openFdaSearch,
  originalApproval,
  toTrial,
  type RawStudy,
} from "./lib/apis";
import { canonicalDrugName, matchesAlias, nameKey, normalizeName } from "./lib/match";
import { eventId, recomputeStages, type NewEvent } from "./lib/stages";
import { ctgovUrl } from "../lib/derive";
import {
  AssetsFile,
  ChangelogFile,
  CompaniesFile,
  PendingFile,
  SyncStateFile,
  type Asset,
  type ChangeEvent,
  type Company,
  type PendingItem,
} from "../lib/schema";
import { writeReviewReport, type ReportInput } from "./lib/report";

const ROOT = join(__dirname, "..");
const DATA = join(ROOT, "data");
const args = new Set(process.argv.slice(2));
const REPORT = args.has("--report");
const DRY = args.has("--dry-run");

const now = new Date();
const NOW = now.toISOString();
const TODAY = NOW.slice(0, 10);

function readJson<T>(file: string, fallback: T): T {
  const p = join(DATA, file);
  return existsSync(p) ? (JSON.parse(readFileSync(p, "utf8")) as T) : fallback;
}
function writeJson(file: string, value: unknown) {
  if (DRY) return;
  writeFileSync(join(DATA, file), JSON.stringify(value, null, 2) + "\n");
}

const companies: Company[] = CompaniesFile.parse(readJson("companies.json", []));
const assets: Asset[] = AssetsFile.parse(readJson("assets.json", []));
const changelog: ChangeEvent[] = ChangelogFile.parse(readJson("changelog.json", []));
const pendingPrev = PendingFile.parse(
  readJson("pending-discoveries.json", { generated_at: NOW, items: [] }),
);

const newEvents: ChangeEvent[] = [];
const existingIds = new Set(changelog.map((e) => e.id));

function emit(e: NewEvent) {
  const id = eventId(e);
  if (existingIds.has(id)) return;
  existingIds.add(id);
  newEvents.push({ id, detected_at: NOW, ...e });
}

const human = (s: string | null) => (s ?? "none").replace(/_/g, " ").toLowerCase();
const companyById = new Map(companies.map((c) => [c.id, c]));

// ------------------------------------------------------------------ 1. refresh tracked trials
async function refreshTracked() {
  const ids = [...new Set(assets.flatMap((a) => a.nct_ids))];
  const fresh = new Map((await ctgovByIds(ids)).map((s) => [s.protocolSection.identificationModule.nctId, toTrial(s)]));
  const missing = ids.filter((id) => !fresh.has(id));
  // An outage can look like an empty but successful reply. Failing keeps the last good "synced" time on the site.
  if (missing.length > ids.length / 10) throw new Error(`registry returned only ${fresh.size} of ${ids.length} tracked trials`);

  for (const a of assets) {
    const cname = companyById.get(a.company_id)?.name ?? a.company_id;
    let allFound = true;
    a.trials = a.trials.map((old) => {
      const t = fresh.get(old.nct_id);
      if (!t) {
        allFound = false;
        return old;
      }
      const base = { company_id: a.company_id, asset_id: a.asset_id, nct_id: t.nct_id, source_url: ctgovUrl(t.nct_id), origin: "sync" as const };
      if (old.stage !== t.stage) {
        emit({ ...base, date: t.last_update_posted ?? TODAY, type: "phase_change", from: old.stage, to: t.stage,
          summary: `${cname} · ${a.name}: registry phase for ${t.nct_id} changed ${old.stage ?? "n/a"} → ${t.stage ?? "n/a"}` });
      }
      if (old.overall_status !== t.overall_status) {
        const type = t.overall_status === "COMPLETED" ? "trial_completed"
          : ["TERMINATED", "WITHDRAWN", "SUSPENDED"].includes(t.overall_status) ? "trial_stopped" : "status_change";
        emit({ ...base, date: t.last_update_posted ?? TODAY, type, from: old.overall_status, to: t.overall_status,
          summary: `${cname} · ${a.name}: ${t.nct_id} status ${human(old.overall_status)} → ${human(t.overall_status)}` });
      }
      if (old.primary_completion_date !== t.primary_completion_date) {
        emit({ ...base, date: t.last_update_posted ?? TODAY, type: "completion_date_change", from: old.primary_completion_date, to: t.primary_completion_date,
          summary: `${cname} · ${a.name}: ${t.nct_id} primary completion ${old.primary_completion_date ?? "n/a"} → ${t.primary_completion_date ?? "n/a"}` });
      }
      return t;
    });
    if (allFound && a.trials.length) a.last_verified_at = NOW;
  }
  return { checked: fresh.size, missing };
}

// ------------------------------------------------------------------ 2. discovery
const skipped: { company_id: string; nct_id: string; reason: string; title: string }[] = [];

async function discover() {
  const tracked = new Set(assets.flatMap((a) => a.nct_ids));
  const claimed = new Set<string>();
  const pending: PendingItem[] = [];
  const prevFirstSeen = new Map(pendingPrev.items.map((i) => [i.key, i.first_seen]));

  for (const c of companies) {
    // The registry's sponsor search is accent-sensitive ("schrodinger" finds nothing), so always include the real name.
    const terms = [...new Set([c.name, ...c.sponsor_aliases.map((a) => a.replace(/^=/, ""))])];
    const studies = new Map<string, RawStudy>();
    for (const term of terms) {
      for (const s of await ctgovBySponsor(term)) studies.set(s.protocolSection.identificationModule.nctId, s);
    }
    for (const [nct, s] of studies) {
      if (tracked.has(nct) || claimed.has(nct) || c.excluded_nct_ids.includes(nct)) continue;
      const t = toTrial(s);
      const lead = matchesAlias(t.lead_sponsor, c.sponsor_aliases);
      const collab = t.collaborators.some((x) => matchesAlias(x, c.sponsor_aliases));
      if (!lead && !collab) continue; // free-text search noise
      claimed.add(nct);
      const studyType = s.protocolSection.designModule?.studyType ?? "";
      let reason = lead ? "lead sponsor matches alias" : "collaborator matches alias (partner-sponsored?)";
      if (studyType !== "INTERVENTIONAL") {
        skipped.push({ company_id: c.id, nct_id: nct, reason: `${studyType.toLowerCase() || "unknown"} study`, title: t.title });
        continue;
      }
      if (lead && !t.stage) reason += `; phase ${t.phases.join("/") || "n/a"} has no stage`;
      pending.push({
        key: `ctgov:${nct}`, kind: "ctgov_trial", company_id: c.id, match_reason: reason,
        nct_id: nct, application_number: null, title: t.title, sponsor: t.lead_sponsor,
        collaborators: t.collaborators, phases: t.phases, status: t.overall_status,
        interventions: (s.protocolSection.armsInterventionsModule?.interventions ?? []).map((i) => i.name),
        first_seen: prevFirstSeen.get(`ctgov:${nct}`) ?? TODAY, source_url: ctgovUrl(nct),
      });
    }
  }

  // Out-licensed assets: the partner sponsors new trials, so sponsor search never sees them. Search by drug name.
  for (const a of assets.filter((x) => x.partner)) {
    const names = [a.name, ...a.aliases].map(canonicalDrugName);
    const keys = new Set(names.map(nameKey));
    const excluded = companyById.get(a.company_id)?.excluded_nct_ids ?? [];
    for (const s of await ctgovByIntervention([...new Set(names)])) {
      const t = toTrial(s);
      if (tracked.has(t.nct_id) || claimed.has(t.nct_id) || excluded.includes(t.nct_id) || !t.stage) continue;
      const interventions = s.protocolSection.armsInterventionsModule?.interventions ?? [];
      if (!interventions.some((i) => [i.name, ...(i.otherNames ?? [])].some((n) => keys.has(nameKey(n))))) continue;
      claimed.add(t.nct_id);
      pending.push({
        key: `ctgov:${t.nct_id}`, kind: "ctgov_trial", company_id: a.company_id,
        match_reason: `trial of tracked partnered asset ${a.asset_id}`,
        nct_id: t.nct_id, application_number: null, title: t.title, sponsor: t.lead_sponsor,
        collaborators: t.collaborators, phases: t.phases, status: t.overall_status,
        interventions: interventions.map((i) => i.name),
        first_seen: prevFirstSeen.get(`ctgov:${t.nct_id}`) ?? TODAY, source_url: ctgovUrl(t.nct_id),
      });
    }
  }
  return { pending, prevFirstSeen };
}

// ------------------------------------------------------------------ 3. openFDA
type FdaFinding = { company_id: string; asset_id: string | null; application_number: string; sponsor: string; names: string[]; approval_date: string | null };
const fdaFindings: FdaFinding[] = [];
const fdaNameOnly: { asset_id: string; application_number: string; sponsor: string }[] = [];
let fdaQueries = 0;

const isInn = (n: string) => /^[a-z][a-z -]{4,}$/i.test(n.trim()) && !/\d/.test(n);

async function checkFda(pending: PendingItem[], prevFirstSeen: Map<string, string>) {
  const linkedApps = new Set(assets.map((a) => a.approval?.application_number).filter(Boolean));

  for (const a of assets) {
    const company = companyById.get(a.company_id)!;
    // An approval only links if the applicant is the company itself or the asset's named partner.
    const sponsorOk = (sponsor: string) =>
      matchesAlias(sponsor, company.sponsor_aliases) ||
      (!!a.partner && (matchesAlias(sponsor, [a.partner]) || matchesAlias(a.partner, [normalizeName(sponsor)])));
    const names = [a.name, ...a.aliases].filter(isInn).map((n) => n.toLowerCase().trim());
    for (const n of [...new Set(names)]) {
      fdaQueries++;
      const apps = await openFdaSearch(`openfda.generic_name:"${n}" products.active_ingredients.name:"${n}" openfda.brand_name:"${n}"`);
      for (const app of apps) {
        if (!/^(NDA|BLA)/.test(app.application_number)) continue; // generics are never a company's own approval
        if (!fdaNames(app).map((x) => x.toLowerCase()).includes(n)) continue;
        const date = originalApproval(app);
        if (!sponsorOk(app.sponsor_name)) {
          fdaNameOnly.push({ asset_id: a.asset_id, application_number: app.application_number, sponsor: app.sponsor_name });
          continue;
        }
        fdaFindings.push({ company_id: a.company_id, asset_id: a.asset_id, application_number: app.application_number, sponsor: app.sponsor_name, names: fdaNames(app), approval_date: date });
        if (!date || a.approval) continue;
        const brand = app.openfda?.brand_name?.[0] ?? app.products?.[0]?.brand_name ?? a.name;
        a.approval = { application_number: app.application_number, brand_name: brand, sponsor_name: app.sponsor_name, approval_date: date, source_url: fdaSourceUrl(app.application_number) };
        if (!a.source_urls.includes(a.approval.source_url)) a.source_urls.push(a.approval.source_url);
        linkedApps.add(app.application_number);
        emit({ date, type: "approval", company_id: a.company_id, asset_id: a.asset_id, nct_id: null, from: a.stage, to: "Approved",
          summary: `${company.name} · ${a.name}: FDA approval of ${brand} (${app.application_number}, applicant ${app.sponsor_name})`,
          source_url: a.approval.source_url, origin: "sync" });
      }
    }
  }

  for (const c of companies) {
    for (const alias of new Set(c.sponsor_aliases.map((x) => x.replace(/^=/, "")))) {
      fdaQueries++;
      const apps = await openFdaSearch(`sponsor_name:"${alias.toUpperCase()}"`);
      for (const app of apps) {
        if (!/^(NDA|BLA)/.test(app.application_number)) continue;
        if (!matchesAlias(app.sponsor_name, c.sponsor_aliases) || linkedApps.has(app.application_number)) continue;
        const date = originalApproval(app);
        fdaFindings.push({ company_id: c.id, asset_id: null, application_number: app.application_number, sponsor: app.sponsor_name, names: fdaNames(app), approval_date: date });
        const key = `fda:${app.application_number}`;
        if (pending.some((p) => p.key === key)) continue;
        pending.push({
          key, kind: "fda_application", company_id: c.id, match_reason: `openFDA sponsor_name "${app.sponsor_name}" matches alias${date ? `; original approval ${date}` : "; no original approval"}`,
          nct_id: null, application_number: app.application_number, title: fdaNames(app).join(" / ") || app.application_number,
          sponsor: app.sponsor_name, collaborators: [], phases: [], status: date ? "APPROVED" : null, interventions: fdaNames(app),
          first_seen: prevFirstSeen.get(key) ?? TODAY, source_url: fdaSourceUrl(app.application_number),
        });
      }
    }
  }
}

// ------------------------------------------------------------------ 4. derive
function updateStages() {
  for (const { company: c, asset, from, to } of recomputeStages(companies, assets)) {
    // Approvals already have their own event, dated to the FDA action.
    if (asset && to !== "Approved") {
      emit({ date: TODAY, type: "phase_change", company_id: c.id, asset_id: asset.asset_id, nct_id: null, from, to,
        summary: `${c.name} · ${asset.name} stage ${from} → ${to}`, source_url: asset.source_urls[0], origin: "sync" });
    }
    if (!asset) {
      const top = assets.find((a) => a.company_id === c.id && a.stage === to);
      emit({ date: top?.approval?.approval_date ?? TODAY, type: "highest_stage_change", company_id: c.id, asset_id: top?.asset_id ?? null, nct_id: null, from, to,
        summary: `${c.name} highest stage ${from} → ${to}`, source_url: top?.source_urls[0] ?? c.website, origin: "sync" });
    }
  }
}

// ------------------------------------------------------------------ main
async function main() {
  console.log(`sync-trials ${DRY ? "(dry run) " : ""}at ${NOW}`);
  const { checked, missing } = await refreshTracked();
  console.log(`refreshed ${checked} tracked trials; ${missing.length} missing from registry`);

  const { pending, prevFirstSeen } = await discover();
  console.log(`discovery: ${pending.length} pending`);

  updateStages();
  await checkFda(pending, prevFirstSeen);
  updateStages();

  assets.sort((a, b) => a.company_id.localeCompare(b.company_id) || a.asset_id.localeCompare(b.asset_id));
  const allEvents = [...newEvents, ...changelog].sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
  const pendingOut = { generated_at: NOW, items: pending.sort((a, b) => a.company_id.localeCompare(b.company_id) || a.key.localeCompare(b.key)) };
  const state = { last_synced_at: NOW, ctgov_records_checked: checked, fda_queries: fdaQueries, changes_detected: newEvents.length, openfda_last_updated: openFdaLastUpdated };

  // Validate everything before touching disk: bad data never lands in git.
  CompaniesFile.parse(companies);
  AssetsFile.parse(assets);
  ChangelogFile.parse(allEvents);
  PendingFile.parse(pendingOut);
  SyncStateFile.parse(state);

  writeJson("companies.json", companies);
  writeJson("assets.json", assets);
  writeJson("changelog.json", allEvents);
  writeJson("pending-discoveries.json", pendingOut);
  writeJson("sync-state.json", state);

  const prevKeys = new Set(pendingPrev.items.map((i) => i.key));
  const newPending = pending.filter((p) => !prevKeys.has(p.key));
  if (!DRY) {
    mkdirSync(join(ROOT, ".sync"), { recursive: true });
    writeFileSync(join(ROOT, ".sync", "issue-body.md"), issueBody(newPending));
  }
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(process.env.GITHUB_OUTPUT, `changes=${state.changes_detected}\nnew_pending=${newPending.length}\n`);
  }

  if (REPORT && !DRY) {
    const input: ReportInput = { companies, assets, pending, skipped, missing, fdaFindings, fdaNameOnly, generatedAt: NOW };
    writeReviewReport(join(ROOT, "NEEDS_REVIEW.md"), input);
    console.log("wrote NEEDS_REVIEW.md");
  }
  console.log(`assets ${assets.length}; new events ${newEvents.length}; new pending ${newPending.length}`);
}

function issueBody(items: PendingItem[]): string {
  const rows = items.map((p) =>
    `- [ ] **${companyById.get(p.company_id)?.name ?? p.company_id}**: [${p.nct_id ?? p.application_number}](${p.source_url}) ${p.title.slice(0, 120)}  \n  sponsor: ${p.sponsor}; ${p.match_reason}; phases: ${p.phases.join("/") || "n/a"}; status: ${p.status ?? "n/a"}`,
  );
  return [
    `The daily sync found ${items.length} new registry or FDA record(s) that might belong to tracked companies.`,
    "",
    "Nothing below has been added to the dataset. Accept or reject each one with `npm run curate` (commands are in the README), then commit.",
    "",
    ...rows,
    "",
    "Full queue: `data/pending-discoveries.json`.",
  ].join("\n");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
