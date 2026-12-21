/**
 * CI gate: npm run validate-data
 * Fails if any row violates the Zod schema, if any asset lacks a valid NCT ID
 * or source URL, or if derived fields drift from what the rules compute.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { ZodType } from "zod";
import { deriveAssetStage, deriveCompanyStage } from "../lib/derive";
import {
  AssetsFile,
  ChangelogFile,
  CompaniesFile,
  PendingFile,
  SyncStateFile,
  type Asset,
  type Company,
} from "../lib/schema";

const DATA = join(__dirname, "..", "data");
const errors: string[] = [];

function load<T>(file: string, schema: ZodType<T>, required = true): T | null {
  const p = join(DATA, file);
  if (!existsSync(p)) {
    if (required) errors.push(`${file}: missing`);
    return null;
  }
  const parsed = schema.safeParse(JSON.parse(readFileSync(p, "utf8")));
  if (!parsed.success) {
    for (const i of parsed.error.issues.slice(0, 50)) errors.push(`${file} ${i.path.join(".")}: ${i.message}`);
    return null;
  }
  return parsed.data;
}

const companies = load("companies.json", CompaniesFile) as Company[] | null;
const assets = load("assets.json", AssetsFile) as Asset[] | null;
const changelog = load("changelog.json", ChangelogFile);
load("pending-discoveries.json", PendingFile, false);
load("sync-state.json", SyncStateFile, false);

if (companies && assets) {
  const ids = new Set<string>();
  for (const c of companies) {
    if (ids.has(c.id)) errors.push(`companies.json: duplicate id ${c.id}`);
    ids.add(c.id);
  }
  const assetIds = new Set<string>();
  const nctOwner = new Map<string, string>();
  for (const a of assets) {
    const where = `assets.json ${a.asset_id}`;
    if (assetIds.has(a.asset_id)) errors.push(`${where}: duplicate asset_id`);
    assetIds.add(a.asset_id);
    if (!ids.has(a.company_id)) errors.push(`${where}: unknown company_id ${a.company_id}`);
    if (a.source_urls.length === 0) errors.push(`${where}: needs at least one source_url`);
    for (const n of a.nct_ids) {
      if (nctOwner.has(n)) errors.push(`${where}: ${n} also tracked under ${nctOwner.get(n)}`);
      nctOwner.set(n, a.asset_id);
      const company = companies.find((c) => c.id === a.company_id);
      if (company?.excluded_nct_ids.includes(n)) errors.push(`${where}: ${n} is in ${company.id}.excluded_nct_ids`);
    }
    if (deriveAssetStage(a) !== a.stage) errors.push(`${where}: stage ${a.stage} but rules derive ${deriveAssetStage(a)}`);
  }
  for (const c of companies) {
    const derived = deriveCompanyStage(assets.filter((a) => a.company_id === c.id));
    if (derived !== c.highest_stage) errors.push(`companies.json ${c.id}: highest_stage ${c.highest_stage} but rules derive ${derived}`);
    if (!existsSync(join("public", "logos", `${c.id}.webp`))) errors.push(`companies.json ${c.id}: no logo at public/logos/${c.id}.webp`);
  }
  if (changelog) {
    for (const e of changelog) {
      if (!ids.has(e.company_id)) errors.push(`changelog.json ${e.id}: unknown company ${e.company_id}`);
      if (e.asset_id && !assetIds.has(e.asset_id)) errors.push(`changelog.json ${e.id}: unknown asset ${e.asset_id}`);
    }
    if (new Set(changelog.map((e) => e.id)).size !== changelog.length) errors.push("changelog.json: duplicate event ids");
  }
}

if (errors.length) {
  console.error(`validate-data: ${errors.length} problem(s)\n` + errors.map((e) => `  - ${e}`).join("\n"));
  process.exit(1);
}
console.log(`validate-data: OK (${companies?.length} companies, ${assets?.length} assets, ${changelog?.length} events)`);
