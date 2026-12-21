import assert from "node:assert/strict";
import { test } from "node:test";
import { deriveAssetStage, deriveCompanyStage, stageFromPhases } from "../lib/derive";
import { AssetSchema, CompanySchema, type Trial } from "../lib/schema";
import { matchesAlias, nameKey, pickIntervention } from "./lib/match";
import type { RawStudy } from "./lib/apis";
import assets from "../data/assets.json";
import companies from "../data/companies.json";

const trial = (stage: Trial["stage"], overall_status: Trial["overall_status"]) => ({ stage, overall_status }) as Trial;
const study = (interventions: { type: string; name: string }[]) =>
  ({ protocolSection: { armsInterventionsModule: { interventions } } }) as unknown as RawStudy;

test("phases map to stages", () => {
  assert.equal(stageFromPhases(["PHASE1", "PHASE2"]), "Phase 1/2");
  assert.equal(stageFromPhases(["PHASE2", "PHASE3"]), "Phase 2/3");
  assert.equal(stageFromPhases(["NA"]), null);
  assert.equal(stageFromPhases(["PHASE4"]), null);
});
test("withdrawn and unstarted trials do not advance a stage", () => {
  const trials = [trial("Phase 3", "WITHDRAWN"), trial("Phase 2", "NOT_YET_RECRUITING"), trial("Phase 1", "COMPLETED")];
  assert.equal(deriveAssetStage({ approval: null, stage_override: null, trials }), "Phase 1");
});
test("discontinued assets do not set a company's highest stage", () => {
  assert.equal(deriveCompanyStage([{ stage: "Discontinued" }, { stage: "Phase 1" }]), "Phase 1");
  assert.equal(deriveCompanyStage([{ stage: "Discontinued" }]), "Discontinued");
});
test("sponsor matching ignores accents and suffixes but not whole words", () => {
  assert.ok(matchesAlias("Schrödinger, Inc.", ["schrodinger"]));
  assert.ok(!matchesAlias("Entos Pharmaceuticals Inc.", ["=entos"]));
  assert.ok(!matchesAlias("Heidelberg University", ["=berg"]));
});
test("the company's drug is picked from messy intervention names", () => {
  assert.equal(pickIntervention(study([{ type: "DRUG", name: "aleniglipron or placebo" }]))?.name, "aleniglipron");
  assert.equal(pickIntervention(study([{ type: "DRUG", name: "Fulvestrant" }, { type: "DRUG", name: "RLY-2608" }]))?.name, "RLY-2608");
  assert.equal(pickIntervention(study([{ type: "DRUG", name: "Placebo" }])), null);
  assert.equal(nameKey("SAD Dose 1 - ABS201 Single Dose"), nameKey("ABS201"));
});
test("schema rejects funding without a source and assets without a receipt", () => {
  const c = companies.find((x) => x.total_funding_usd)!;
  assert.ok(CompanySchema.safeParse(c).success);
  assert.ok(!CompanySchema.safeParse({ ...c, funding_source_url: null }).success);
  assert.ok(!AssetSchema.safeParse({ ...assets[0], nct_ids: [], trials: [], source_urls: [] }).success);
  assert.ok(!AssetSchema.safeParse({ ...assets[0], stage: "Approved", approval: null }).success);
});
