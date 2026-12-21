/**
 * Reviewer tool for the pending-discoveries queue. Every command fetches live
 * registry data, re-derives stages, validates, and only then writes.
 *
 *   npm run curate -- add-asset --company relay --nct NCT04526106 --name "Lirafugratinib (RLY-4008)" \
 *       --aliases lirafugratinib,RLY-4008 --partner "Elevar Therapeutics" \
 *       [--attribution "AI-Assisted / Physics+ML" --source https://...] [--notes "..."]
 *   npm run curate -- attach  --asset insilico-ism8969 --nct NCT07581431
 *   npm run curate -- exclude --company relay --nct NCT04622527
 *
 *   npm run curate -- merge   --into relay-rly-2608 --from relay-zovegalisib [--name "Zovegalisib (RLY-2608)"]
 *   npm run curate -- discontinue --asset verge-vrg50635 --source https://... --reason "Company ended development"
 *   npm run curate -- add-receipt --company x --name Y --stage "Phase 1" --indication Z --source https://... --reason "..."
 *
 * A command that moves a stage also records a dated correction in the changelog.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ctgovByIds, toTrial } from "./lib/apis";
import { guessArea, guessModality, slugify } from "./lib/match";
import { eventId, recomputeStages, type NewEvent } from "./lib/stages";
import { ctgovUrl, leadTrial } from "../lib/derive";
import { Attribution, AssetsFile, ChangelogFile, CompaniesFile, PendingFile, Stage, type Asset } from "../lib/schema";

const DATA = join(__dirname, "..", "data");
const read = (f: string) => JSON.parse(readFileSync(join(DATA, f), "utf8"));
const write = (f: string, v: unknown) => writeFileSync(join(DATA, f), JSON.stringify(v, null, 2) + "\n");

const [cmd, ...rest] = process.argv.slice(2);
const opt: Record<string, string> = {};
for (let i = 0; i < rest.length; i += 2) opt[rest[i].replace(/^--/, "")] = rest[i + 1];
const need = (k: string) => {
  if (!opt[k]) throw new Error(`--${k} is required for ${cmd}`);
  return opt[k];
};

async function main() {
  const companies = CompaniesFile.parse(read("companies.json"));
  const assets = AssetsFile.parse(read("assets.json"));
  const pending = PendingFile.parse(read("pending-discoveries.json"));
  const ncts = (opt.nct ?? "").split(",").filter(Boolean);
  const changelog = ChangelogFile.parse(read("changelog.json"));
  const existing = new Set(assets.map((a) => a.asset_id));
  const now = new Date().toISOString();

  if (cmd === "exclude") {
    const c = companies.find((x) => x.id === need("company"));
    if (!c) throw new Error("unknown company");
    c.excluded_nct_ids = [...new Set([...c.excluded_nct_ids, ...ncts])].sort();
  } else if (cmd === "merge") {
    const into = assets.find((x) => x.asset_id === need("into"));
    const from = assets.find((x) => x.asset_id === need("from"));
    if (!into || !from || into === from) throw new Error("--into and --from must be two known assets");
    if (into.company_id !== from.company_id) throw new Error("assets belong to different companies");
    const oldName = into.name;
    into.name = opt.name ?? into.name;
    into.aliases = [...new Set([oldName, ...into.aliases, from.name, ...from.aliases])].filter((n) => n !== into.name);
    into.trials.push(...from.trials);
    into.nct_ids.push(...from.nct_ids);
    into.source_urls = [...new Set([...into.source_urls, ...from.source_urls])];
    into.approval ??= from.approval;
    assets.splice(assets.indexOf(from), 1);
    for (const e of changelog) if (e.asset_id === from.asset_id) e.asset_id = into.asset_id;
  } else if (cmd === "discontinue") {
    const a = assets.find((x) => x.asset_id === need("asset"));
    if (!a) throw new Error("unknown asset");
    a.stage_override = { stage: "Discontinued", reason: need("reason"), source_url: need("source") };
    a.source_urls = [...new Set([...a.source_urls, need("source")])];
  } else if (cmd === "add-receipt") {
    const c = companies.find((x) => x.id === need("company"));
    if (!c) throw new Error("unknown company");
    assets.push({
      asset_id: `${c.id}-${slugify(need("name"))}`, company_id: c.id, name: need("name"), aliases: [],
      indication: need("indication"),
      therapeutic_area: guessArea([need("indication")]),
      modality: c.ai_modality_focus, stage: "Preclinical", ai_attribution: c.default_attribution,
      attribution_basis: "Provisional", nct_ids: [], trials: [], trial_status: null, primary_completion_date: null,
      partner: opt.partner ?? null, verification_level: "Curated Receipt", source_urls: [need("source")],
      last_verified_at: now, approval: null,
      stage_override: { stage: Stage.parse(need("stage")), reason: need("reason"), source_url: need("source") },
      notes: opt.notes ?? "",
    });
  } else if (cmd === "add-asset" || cmd === "attach") {
    if (!ncts.length) throw new Error("--nct is required");
    const taken = assets.flatMap((a) => a.nct_ids).filter((n) => ncts.includes(n));
    if (taken.length) throw new Error(`already tracked: ${taken.join(", ")}`);
    const trials = (await ctgovByIds(ncts)).map(toTrial);
    if (trials.length !== ncts.length) throw new Error("some NCT IDs were not found on ClinicalTrials.gov");

    if (cmd === "attach") {
      const a = assets.find((x) => x.asset_id === need("asset"));
      if (!a) throw new Error("unknown asset");
      a.trials.push(...trials);
      a.nct_ids.push(...ncts);
      a.source_urls.push(...ncts.map(ctgovUrl));
    } else {
      const c = companies.find((x) => x.id === need("company"));
      if (!c) throw new Error("unknown company");
      const name = need("name");
      const aliases = (opt.aliases ?? "").split(",").map((s) => s.trim()).filter(Boolean);
      const curated = !!(opt.attribution && opt.source);
      const lead = leadTrial(trials)!;
      const asset: Asset = {
        asset_id: `${c.id}-${slugify(name)}`,
        company_id: c.id,
        name,
        aliases,
        indication: opt.indication ?? lead.conditions.find((x) => guessArea([x]) !== "Other") ?? lead.conditions[0] ?? "Not stated in registry",
        therapeutic_area: guessArea(lead.conditions, lead.title),
        modality: guessModality([name, ...aliases], c.ai_modality_focus),
        stage: "Preclinical",
        ai_attribution: opt.attribution ? Attribution.parse(opt.attribution) : c.default_attribution,
        attribution_basis: curated ? "Curated" : "Provisional",
        ...(curated && { attribution_source_url: opt.source }),
        nct_ids: ncts,
        trials,
        trial_status: null,
        primary_completion_date: null,
        partner: opt.partner ?? null,
        verification_level: "API-Verified",
        source_urls: [...ncts.map(ctgovUrl), ...(opt.source ? [opt.source] : [])],
        last_verified_at: now,
        approval: null,
        stage_override: null,
        notes: opt.notes ?? "Added by reviewer from the pending-discoveries queue.",
      };
      if (assets.some((a) => a.asset_id === asset.asset_id)) throw new Error(`asset_id ${asset.asset_id} exists`);
      assets.push(asset);
    }
  } else {
    throw new Error("usage: curate add-asset|attach|exclude|merge|discontinue|add-receipt (see header comment)");
  }

  for (const { company: c, asset, from, to } of recomputeStages(companies, assets)) {
    if (asset && !existing.has(asset.asset_id)) continue; // a new entry has no earlier stage to correct
    const cause = asset ?? assets.find((a) => a.company_id === c.id && a.stage === to);
    const event: NewEvent = {
      date: now.slice(0, 10), type: "correction", company_id: c.id, asset_id: cause?.asset_id ?? null, nct_id: null, from, to,
      summary: `${c.name}${asset ? ` · ${asset.name}` : ""}: ${asset ? "stage" : "highest stage"} corrected from ${from} to ${to}`,
      source_url: opt.source ?? cause?.source_urls[0] ?? c.website, origin: "manual",
    };
    const id = eventId(event);
    if (!changelog.some((e) => e.id === id)) changelog.push({ id, detected_at: now, ...event });
  }
  pending.items = pending.items.filter((p) => !p.nct_id || !ncts.includes(p.nct_id));

  write("companies.json", CompaniesFile.parse(companies));
  write("assets.json", AssetsFile.parse(assets).sort((a, b) => a.company_id.localeCompare(b.company_id) || a.asset_id.localeCompare(b.asset_id)));
  write("changelog.json", ChangelogFile.parse(changelog).sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id)));
  write("pending-discoveries.json", PendingFile.parse(pending));
  console.log(`${cmd} ok: ${ncts.join(", ") || opt.asset || opt.into || opt.name}`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
