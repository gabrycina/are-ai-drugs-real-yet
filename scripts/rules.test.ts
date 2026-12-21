/** Each rule that has ever been broken, checked against random input. `npm test` */
import assert from "node:assert/strict";
import { test } from "node:test";
import * as fc from "fast-check";
import { ATTRIBUTIONS, MODALITIES, STAGES, STAGE_RANK } from "../lib/constants";
import { cell } from "../lib/csv";
import { assets, companies, drugs, rows } from "../lib/data";
import { STAGE_BUCKETS, STAGE_COUNTING_STATUSES, deriveAssetStage, deriveCompanyStage, stageFromPhases } from "../lib/derive";
import { AssetSchema, CompanySchema, TRIAL_STATUSES, type Trial } from "../lib/schema";
import { COHORTS } from "../lib/site";
import { DEFAULT_VIEW, SORT_KEYS, parseView, viewUrl, type View } from "../lib/url-state";
import { RESTS, glide, pace } from "../lib/film";
import { SHELVES, headline, inCohort, selectRows, summarize, usd, verdict } from "../lib/view";
import { matchesAlias, nameKey } from "./lib/match";
import { eventId, recomputeStages, type NewEvent } from "./lib/stages";

const RUNS = Number(process.env.RUNS ?? 1000);
const check = <T>(arb: fc.Arbitrary<T>, holds: (x: T) => void, runs = RUNS) => fc.assert(fc.property(arb, holds), { numRuns: runs });

const stage = fc.constantFrom(...STAGES);
const liveStage = fc.constantFrom(...STAGES.filter((s) => s !== "Discontinued"));
const trial = fc.record({
  stage: fc.option(fc.constantFrom("Phase 1", "Phase 1/2", "Phase 2", "Phase 2/3", "Phase 3")),
  overall_status: fc.constantFrom(...TRIAL_STATUSES),
}) as fc.Arbitrary<Trial>;
const view: fc.Arbitrary<View> = fc.record({
  cohort: fc.constantFrom(...COHORTS.map((c) => c.id)),
  baseline: fc.constantFrom("" as const, "1" as const),
  q: fc.oneof(fc.string({ unit: "grapheme" }), fc.constantFrom("", "phase", "NCT0", "relay")),
  stage: fc.constantFrom("", ...STAGE_BUCKETS),
  role: fc.constantFrom("", ...ATTRIBUTIONS),
  modality: fc.constantFrom("", ...MODALITIES),
  owner: fc.constantFrom("", "public", "private"),
  sort: fc.constantFrom(...SORT_KEYS),
  dir: fc.constantFrom("asc" as const, "desc" as const),
}, { noNullPrototype: true });
const asset = (trials: Trial[]) => ({ approval: null, stage_override: null, trials });

test("a shared link reproduces the exact view", () =>
  check(view, (v) => assert.deepEqual(parseView(new URL(viewUrl(v), "https://x.test").search), v)));

test("any junk in the address still gives a working view", () =>
  check(fc.string({ unit: "grapheme" }), (s) => {
    const v = parseView(`?${s}`);
    assert.deepEqual(Object.keys(v).sort(), Object.keys(DEFAULT_VIEW).sort());
    selectRows(rows, v);
  }));

test("every company is found by its name, in any case and without accents", () => {
  for (const c of companies) {
    for (const q of [c.name, c.name.toUpperCase(), c.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "")]) {
      assert.ok(selectRows(rows, { ...DEFAULT_VIEW, q }).some((r) => r.id === c.id), `"${q}" does not find ${c.name}`);
    }
  }
});

test("every drug is found by its name, alias, disease area, condition and trial number", () => {
  for (const a of assets) {
    for (const q of [a.name, ...a.aliases, a.therapeutic_area, a.indication, ...a.nct_ids]) {
      assert.ok(selectRows(rows, { ...DEFAULT_VIEW, q }).some((r) => r.id === a.company_id), `"${q}" does not find ${a.company_id}`);
    }
  }
});

test("filtering and sorting never invent, repeat or misplace a company", () =>
  check(view, (v) => {
    const shown = selectRows(rows, v);
    assert.equal(new Set(shown).size, shown.length);
    if (v.sort === "funding") {
      const unknown = shown.findIndex((r) => r.funding === null);
      if (unknown >= 0) assert.ok(shown.slice(unknown).every((r) => r.funding === null), "unknown funding must sort last");
    }
  }));

test("the headline numbers add up for every cohort", () => {
  for (const { id } of COHORTS) {
    const s = summarize(rows.filter((r) => inCohort(r, id)));
    assert.equal(Object.values(s.stages).reduce((a, b) => a + b, 0), s.companies);
    assert.ok(s.generativeApproved <= s.approved);
  }
  const size = (id: "all" | "le2020" | "ge2021") => rows.filter((r) => inCohort(r, id)).length;
  assert.equal(size("le2020") + size("ge2021"), size("all"));
});

test("the lead drug shown is the one that sets the company's stage", () => {
  for (const r of rows.filter((x) => x.lead)) {
    assert.ok(assets.some((a) => a.company_id === r.id && a.name === r.lead!.name && a.stage === r.stage), r.name);
  }
});

test("the opening scene shows every drug once, on the shelf its trials support", () => {
  assert.equal(drugs.length, assets.length);
  assert.ok(drugs.every((d) => SHELVES[d.shelf]), "every drug has a shelf");
  assert.equal(drugs.filter((d) => d.shelf === SHELVES.length - 1).length, assets.filter((a) => a.approval).length);
  for (const d of drugs.filter((x) => x.stage === "Discontinued")) assert.notEqual(d.reached, "Discontinued");
});

test("a trial that has not started never changes a stage", () =>
  check(fc.tuple(fc.array(trial), trial), ([trials, extra]) => {
    fc.pre(!STAGE_COUNTING_STATUSES.has(extra.overall_status));
    assert.equal(deriveAssetStage(asset([...trials, extra])), deriveAssetStage(asset(trials)));
  }));

test("more trials never lower a stage, and their order is irrelevant", () =>
  check(fc.tuple(fc.array(trial), trial), ([trials, extra]) => {
    const before = deriveAssetStage(asset(trials));
    const after = deriveAssetStage(asset([extra, ...trials]));
    assert.ok(STAGE_RANK[after] >= STAGE_RANK[before]);
    assert.equal(after, deriveAssetStage(asset([...trials, extra])));
  }));

test("a discontinued drug never sets the stage of a company with a live one", () =>
  check(fc.tuple(fc.array(stage), liveStage), ([stages, live]) => {
    const all = [...stages, live].map((s) => ({ stage: s }));
    assert.equal(deriveCompanyStage(all), deriveCompanyStage(all.filter((a) => a.stage !== "Discontinued")));
  }));

test("phases map to one stage in any order", () => {
  check(fc.shuffledSubarray(["NA", "EARLY_PHASE1", "PHASE1", "PHASE2", "PHASE3", "PHASE4"]), (p) =>
    assert.equal(stageFromPhases(p), stageFromPhases([...p].reverse())));
  assert.equal(stageFromPhases(["PHASE1", "PHASE2"]), "Phase 1/2");
  assert.equal(stageFromPhases(["PHASE2", "PHASE3"]), "Phase 2/3");
  assert.equal(stageFromPhases(["NA"]), null);
  assert.equal(stageFromPhases(["PHASE4"]), null);
});

test("recalculating stages twice changes nothing the second time", () =>
  check(fc.array(fc.tuple(fc.nat(assets.length - 1), trial)), (edits) => {
    const cs = structuredClone(companies), as = structuredClone(assets);
    for (const [i, t] of edits) if (as[i].trials[0]) Object.assign(as[i].trials[0], t);
    recomputeStages(cs, as);
    assert.deepEqual(recomputeStages(cs, as), []);
  }, 100));

test("an event keeps its id, and a different change gets a different one", () => {
  const e: NewEvent = { date: "2026-01-01", type: "correction", company_id: "x", asset_id: null, nct_id: null, from: "Phase 1", to: "Phase 2", summary: "x moved", source_url: "https://x.test", origin: "manual" };
  assert.equal(eventId(e), eventId({ ...e, summary: "reworded" }));
  assert.notEqual(eventId(e), eventId({ ...e, to: "Phase 3" }));
});

test("sponsor names match whatever the accents, case or legal suffix, but only on whole words", () => {
  const suffix = fc.constantFrom("", ", Inc.", " Ltd", " GmbH", " Co., Ltd.", " LLC");
  check(fc.tuple(fc.constantFrom(...companies), suffix, fc.boolean()), ([c, end, upper]) => {
    const name = upper ? c.name.toUpperCase() : c.name;
    assert.ok(matchesAlias(name + end, [c.name]));
    assert.ok(!matchesAlias(`x${c.name}`, [c.name]));
  });
  assert.ok(matchesAlias("Schrödinger, Inc.", ["schrodinger"]));
  assert.ok(!matchesAlias("Entos Pharmaceuticals Inc.", ["=entos"]));
  assert.ok(!matchesAlias("Heidelberg University", ["=berg"]));
});

test("a development code is recognised through dose, form and placebo wording", () =>
  check(
    fc.tuple(fc.stringMatching(/^[A-Z]{2,4}$/), fc.integer({ min: 100, max: 99999 }), fc.constantFrom("", "SAD Dose 1 - ", "Oral "), fc.constantFrom("", " Single Dose", " 50 mg tablets", " or placebo", " (IV)")),
    ([letters, n, before, after]) => assert.equal(nameKey(`${before}${letters}-${n}${after}`), `${letters}${n}`.toLowerCase()),
  ));

test("exported cells survive a round trip and cannot run as formulas", () =>
  check(fc.string({ unit: "grapheme" }), (s) => {
    const out = cell(s);
    const read = /^"[^]*"$/.test(out) ? out.slice(1, -1).replace(/""/g, '"') : out;
    assert.ok(read === s || read === `'${s}`);
    assert.ok(!/^[=+@\t\r-]/.test(read));
    if (/[",\r\n]/.test(s)) assert.ok(out.startsWith('"'));
  }));

test("money and headline wording hold at every size", () => {
  check(fc.integer({ min: 1e6, max: 2e11 }), (n) => {
    const m = usd(n).match(/^\$(\d+(?:\.\d)?)([MB])$/);
    assert.ok(m && (m[2] === "B" || Number(m[1]) < 1000), usd(n));
  });
  check(fc.tuple(fc.nat(30), fc.nat(30)), ([a, b]) => {
    const text = headline(Math.max(a, b), Math.min(a, b)).join(" ");
    assert.ok(!/undefined|NaN/.test(text) && text.endsWith("."), text);
  });
});

test("the schema refuses funding without a source and drugs without a receipt", () => {
  const c = companies.find((x) => x.total_funding_usd)!;
  assert.ok(CompanySchema.safeParse(c).success);
  assert.ok(!CompanySchema.safeParse({ ...c, funding_source_url: null }).success);
  assert.ok(!AssetSchema.safeParse({ ...assets[0], nct_ids: [], trials: [], source_urls: [] }).success);
  assert.ok(!AssetSchema.safeParse({ ...assets[0], stage: "Approved", approval: null }).success);
});

test("the page only says who designed the approved drugs when each one has a source", () => {
  const drug = (aiDesigned: boolean, roleSource: string | null) => ({ aiDesigned, roleSource });
  assert.equal(verdict([]), "");
  assert.equal(verdict([drug(false, "x")]), "AI did not design it.");
  assert.equal(verdict([drug(true, "x")]), "AI designed it.");
  assert.equal(verdict([drug(false, "x"), drug(false, "x")]), "AI designed none of them.");
  assert.equal(verdict([drug(true, "x"), drug(false, "x")]), "AI designed 1 of them.");
  assert.equal(verdict([drug(false, "x"), drug(false, null)]), "");
});

test("the film's pace always moves forward, rests at each title and rushes between them", () => {
  const step = 1 / 600;
  const speed = (x: number) => (pace(x + step) - pace(x)) / step;
  for (let x = 0; x < 1; x += step) assert.ok(pace(Math.min(x + step, 1)) > pace(x), `stalls at ${x}`);
  RESTS.forEach((rest, i) => assert.ok(Math.abs(pace(i / (RESTS.length - 1)) - rest) < 1e-9));
  assert.ok(speed(1 / 2) > 5 * speed(1 / 3));
});

test("the camera speeds up, slows down and settles without overshooting, at any frame rate", () => {
  for (const fps of [4, 30, 60, 120]) {
    let c = { at: 0, speed: 0 }, top = 0, topAt = 0;
    for (let i = 1; i <= fps * 3; i++) {
      c = glide(c, 1, 1 / fps);
      assert.ok(c.at <= 1 + 1e-9);
      if (c.speed > top) [top, topAt] = [c.speed, i / fps];
    }
    assert.ok(topAt > 0.1 && topAt < 0.3, `fastest at ${topAt}s at ${fps} fps`);
    assert.ok(c.at > 0.999);
  }
});
