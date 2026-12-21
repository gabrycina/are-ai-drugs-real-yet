import assetsJson from "@/data/assets.json";
import changelogJson from "@/data/changelog.json";
import companiesJson from "@/data/companies.json";
import syncJson from "@/data/sync-state.json";
import { AssetsFile, ChangelogFile, CompaniesFile, SyncStateFile, type ChangeEvent } from "./schema";
import { SITE } from "./site";
import { toDrug, toRow } from "./view";

// Parsed at build time: a row that breaks the schema breaks the deploy, not the page.
export const companies = CompaniesFile.parse(companiesJson);
export const assets = AssetsFile.parse(assetsJson);
export const changelog = ChangelogFile.parse(changelogJson);
export const sync = SyncStateFile.parse(syncJson);
export const rows = companies.map((c) => toRow(c, assets));
export const drugs = assets.map((a) => toDrug(a, companies.find((c) => c.id === a.company_id)!)).sort((a, b) => a.shelf - b.shelf);
/** Feed readers land on the drug's page here, which links on to the source. */
export const eventUrl = (e: ChangeEvent) => `${SITE.url}${e.asset_id ? `/drug/${e.asset_id}` : `/company/${e.company_id}`}`;
