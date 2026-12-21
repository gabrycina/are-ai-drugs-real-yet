"use client";

import { useEffect, useMemo, useState } from "react";
import { STAGE_BUCKETS, baselineStageAt, bucketOf, type StageBucket } from "@/lib/derive";
import { ATTRIBUTIONS, MODALITIES, STAGE_RANK, type Asset, type Company } from "@/lib/schema";
import { COHORTS, DEFAULT_COHORT, disputeUrl, type Cohort } from "@/lib/site";
import { inCohort, leadAsset, summarize, usd } from "@/lib/view";
import { CompanyDrawer } from "./CompanyDrawer";
import { BUCKET_BG, StageMark } from "./StageMark";

type SortKey = "name" | "founded" | "stage" | "assets" | "funding";
const field = "h-11 rounded border border-rule bg-white px-3 text-base sm:h-10 sm:text-[0.95rem]";

export function Explorer({ companies, assets, year, initialCompany }: { companies: Company[]; assets: Asset[]; year: number; initialCompany: string | null }) {
  const [cohort, setCohort] = useState<Cohort>(DEFAULT_COHORT);
  const [baseline, setBaseline] = useState(false);
  const [q, setQ] = useState("");
  const [stage, setStage] = useState("");
  const [attribution, setAttribution] = useState("");
  const [modality, setModality] = useState("");
  const [ownership, setOwnership] = useState("");
  const [sort, setSort] = useState<{ key: SortKey; desc: boolean }>({ key: "stage", desc: true });
  const [open, setOpen] = useState<string | null>(initialCompany);

  const byCompany = useMemo(() => Map.groupBy(assets, (a) => a.company_id), [assets]);
  const pool = useMemo(() => companies.filter((c) => inCohort(c, cohort)), [companies, cohort]);
  const s = useMemo(() => summarize(pool, assets), [pool, assets]);

  // Back and forward buttons open and close the drawer.
  useEffect(() => {
    const onPop = () => setOpen(new URLSearchParams(location.search).get("company"));
    addEventListener("popstate", onPop);
    return () => removeEventListener("popstate", onPop);
  }, []);
  const show = (id: string | null) => {
    setOpen(id);
    history.pushState(null, "", id ? `/?company=${id}` : "/");
  };

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const value = (c: Company): string | number | null => {
      switch (sort.key) {
        case "name": return c.name.toLowerCase();
        case "founded": return c.founded_year;
        case "stage": return STAGE_RANK[c.highest_stage];
        case "assets": return byCompany.get(c.id)?.length ?? 0;
        case "funding": return c.total_funding_usd;
      }
    };
    return pool
      .filter((c) => {
        const own = byCompany.get(c.id) ?? [];
        const text = [c.name, c.ticker, c.hq_country, ...own.flatMap((a) => [a.name, ...a.aliases, a.indication, a.partner, ...a.nct_ids])].join(" ").toLowerCase();
        return (
          (!needle || text.includes(needle)) &&
          (!stage || bucketOf(c.highest_stage) === stage) &&
          (!attribution || own.some((a) => a.ai_attribution === attribution)) &&
          (!modality || c.ai_modality_focus === modality || own.some((a) => a.modality === modality)) &&
          (!ownership || (ownership === "public") === (c.status === "Public"))
        );
      })
      .sort((a, b) => {
        const x = value(a), y = value(b);
        if (x === y) return a.name.localeCompare(b.name);
        if (x === null) return 1; // unknown funding always sorts last
        if (y === null) return -1;
        return (x < y ? -1 : 1) * (sort.desc ? -1 : 1);
      });
  }, [pool, byCompany, q, stage, attribution, modality, ownership, sort]);

  const filtered = q || stage || attribution || modality || ownership;
  const clear = () => { setQ(""); setStage(""); setAttribution(""); setModality(""); setOwnership(""); };
  const selected = companies.find((c) => c.id === open);

  const head = (key: SortKey, label: string, cls = "") => (
    <th scope="col" aria-sort={sort.key === key ? (sort.desc ? "descending" : "ascending") : "none"} className={`py-2 pr-4 font-normal ${cls}`}>
      <button className="cursor-pointer whitespace-nowrap py-1 hover:text-ink" onClick={() => setSort({ key, desc: sort.key === key ? !sort.desc : key !== "name" })}>
        {label}<span aria-hidden className="ml-1 inline-block w-3">{sort.key === key ? (sort.desc ? "↓" : "↑") : ""}</span>
      </button>
    </th>
  );

  return (
    <>
      <section className="pt-10 sm:pt-14">
        <h1 className="max-w-3xl text-balance font-serif text-4xl font-semibold leading-[1.1] sm:text-5xl">Are AI Drugs Real Yet?</h1>
        <p className="mt-4 max-w-2xl text-pretty text-lg leading-relaxed text-muted sm:text-xl">
          {s.approved === 0 ? "No drug" : s.approved === 1 ? "One drug" : `${s.approved} drugs`} from the {s.companies} AI-first companies {cohort === "all" ? "tracked here" : "in this cohort"} {s.approved === 1 || s.approved === 0 ? "has" : "have"} won FDA approval.{" "}
          {s.approved > 0 && s.generativeApproved === 0 && "It was not tagged as generative-AI designed. "}
          {s.companyStages["Final Trial (Ph 3)"]} more {s.companyStages["Final Trial (Ph 3)"] === 1 ? "company has" : "companies have"} a drug in final-stage trials.
        </p>
        <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
          <div role="group" aria-label="Company cohort" className="flex rounded border border-ink">
            {COHORTS.map((c) => (
              <button key={c.id} aria-pressed={cohort === c.id} onClick={() => setCohort(c.id)}
                className={`h-11 cursor-pointer whitespace-nowrap px-3 text-[0.95rem] sm:h-10 sm:px-4 ${cohort === c.id ? "bg-ink text-white" : "hover:bg-wash"}`}>{c.label}</button>
            ))}
          </div>
          <label className="flex h-11 cursor-pointer items-center gap-2 text-[0.95rem] sm:h-10">
            <input type="checkbox" className="size-4 accent-ink" checked={baseline} onChange={(e) => setBaseline(e.target.checked)} />
            Compare with the pharma baseline
          </label>
        </div>
      </section>

      <section aria-label="Key figures" className="mt-8 grid grid-cols-2 border-y border-ink lg:grid-cols-4">
        <Kpi value={String(s.companies)} label="Companies tracked" note={`${s.assets} drug assets, ${s.trials} trials`} />
        <Kpi value={s.funded ? usd(s.capital) : "None yet"} label="Verified capital raised" note={`Sourced for ${s.funded} of ${s.companies} companies`} />
        <Kpi value={String(s.approved)} label="FDA approvals, any AI role" note="Matched in openFDA" />
        <Kpi value={String(s.generativeApproved)} label="Pure Generative-AI Approvals" note="Approved and tagged De Novo" />
      </section>

      <StageBreakdown companies={s.companyStages} assets={s.assetStages} />

      {baseline && (
        <p className="mt-6 max-w-3xl border-l-2 border-ink pl-4 leading-relaxed">
          New drugs commonly take about 10 to 13 years from discovery to approval. The diamond on each row marks where a typical successful programme would be at that company&rsquo;s age.{" "}
          <a className="link" href="/methodology">Assumptions and limits</a>
        </p>
      )}

      <section className="mt-12" aria-label="Companies">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <h2 className="font-serif text-2xl font-semibold">Company pipeline</h2>
          <p className="text-[0.95rem] text-muted">
            Download <a className="link" href="/export/companies.csv" download>companies CSV</a>, <a className="link" href="/export/assets.csv" download>assets CSV</a> or <a className="link" href="/export/dataset.json" download>JSON</a>
          </p>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2 lg:flex">
          <input type="search" aria-label="Search" placeholder="Company, drug, disease or NCT ID" value={q} onChange={(e) => setQ(e.target.value)} className={`${field} col-span-2 lg:w-80`} />
          <Select label="Any stage" value={stage} set={setStage} options={STAGE_BUCKETS} />
          <Select label="Any AI role" value={attribution} set={setAttribution} options={ATTRIBUTIONS} />
          <Select label="Any modality" value={modality} set={setModality} options={MODALITIES} />
          <select aria-label="Ownership" value={ownership} onChange={(e) => setOwnership(e.target.value)} className={`${field} min-w-0`}>
            <option value="">Public and private</option>
            <option value="public">Public</option>
            <option value="private">Not public</option>
          </select>
        </div>
        <p className="mt-3 text-sm text-muted" aria-live="polite">
          {rows.length} {rows.length === 1 ? "company" : "companies"}
          {filtered && <button className="link ml-3 cursor-pointer" onClick={clear}>Clear filters</button>}
        </p>

        <table className="mt-2 w-full text-left text-[0.95rem]">
          <thead className="border-b border-ink text-sm text-muted">
            <tr>
              {head("name", "Company")}
              {head("stage", "Highest stage", "w-32 sm:w-56")}
              <th scope="col" className="hidden py-2 pr-4 font-normal md:table-cell">Lead asset</th>
              {head("assets", "Assets", "hidden text-right sm:table-cell")}
              {head("founded", "Founded", "hidden text-right lg:table-cell")}
              {head("funding", "Funding", "hidden text-right sm:table-cell")}
              <th scope="col" className="hidden py-2 text-right font-normal lg:table-cell">Dispute</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => {
              const own = byCompany.get(c.id) ?? [];
              const lead = leadAsset(own);
              return (
                <tr key={c.id} className="border-b border-rule align-top hover:bg-wash">
                  <th scope="row" className="py-3 pr-4 font-normal">
                    <button className="cursor-pointer text-left text-base font-semibold hover:text-link" onClick={() => show(c.id)}>{c.name}</button>
                    <span className="block text-sm text-muted">{c.hq_country}, {c.ticker ?? c.status.toLowerCase()}</span>
                    <a className="link text-sm lg:hidden" href={disputeUrl(c.name)}>Submit a receipt</a>
                  </th>
                  <td className="py-3 pr-4">
                    <StageMark stage={c.highest_stage} baseline={baseline ? baselineStageAt(year - c.founded_year) : undefined} />
                  </td>
                  <td className="hidden max-w-xs py-3 pr-4 md:table-cell">
                    {lead ? (<>{lead.name}<span className="block text-sm text-muted">{lead.indication}{lead.partner && `, with ${lead.partner}`}</span></>) : <span className="text-muted">No registered trials</span>}
                  </td>
                  <td className="num hidden py-3 pr-7 text-right sm:table-cell">{own.length}</td>
                  <td className="num hidden py-3 pr-7 text-right lg:table-cell">{c.founded_year}</td>
                  <td className="hidden py-3 pr-7 text-right sm:table-cell">
                    {c.total_funding_usd && c.funding_source_url
                      ? <a className="num link" href={c.funding_source_url} title={c.funding_note ?? undefined}>{usd(c.total_funding_usd)}</a>
                      : <span className="text-sm text-muted">Unverified</span>}
                  </td>
                  <td className="hidden whitespace-nowrap py-3 text-right lg:table-cell"><a className="link text-sm" href={disputeUrl(c.name)}>Submit a receipt</a></td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {rows.length === 0 && (
          <p className="py-10 text-muted">No companies match. <button className="link cursor-pointer" onClick={clear}>Clear filters</button></p>
        )}
      </section>

      {selected && <CompanyDrawer key={selected.id} company={selected} assets={byCompany.get(selected.id) ?? []} onClose={() => show(null)} />}
    </>
  );
}

function Kpi({ value, label, note }: { value: string; label: string; note: string }) {
  return (
    <div className="border-rule py-5 pr-3 odd:border-r even:pl-4 [&:nth-child(-n+2)]:border-b lg:border-b-0! lg:border-r lg:pl-5 lg:first:pl-0 lg:last:border-r-0">
      <p className="num text-3xl font-medium sm:text-4xl">{value}</p>
      <p className="mt-1 font-semibold leading-snug">{label}</p>
      <p className="mt-0.5 text-sm text-muted">{note}</p>
    </div>
  );
}

function Select({ label, value, set, options }: { label: string; value: string; set: (v: string) => void; options: readonly string[] }) {
  return (
    <select aria-label={label.replace("Any ", "Filter by ")} value={value} onChange={(e) => set(e.target.value)} className={`${field} min-w-0`}>
      <option value="">{label}</option>
      {options.map((o) => <option key={o}>{o}</option>)}
    </select>
  );
}

function StageBreakdown({ companies, assets }: { companies: Record<StageBucket, number>; assets: Record<StageBucket, number> }) {
  const rows = [["Companies", companies], ["Drug assets", assets]] as const;
  return (
    <section className="mt-8" aria-label="Stage breakdown">
      <h2 className="font-serif text-xl font-semibold">How far they have got</h2>
      <div className="mt-4 space-y-3" aria-hidden>
        {rows.map(([label, counts]) => (
          <div key={label} className="items-center gap-4 sm:grid sm:grid-cols-[6rem_1fr]">
            <span className="text-[0.95rem]">{label}</span>
            <div className="mt-1 flex h-7 gap-0.5 sm:mt-0">
              {STAGE_BUCKETS.map((b) => counts[b] > 0 && (
                <div key={b} title={`${b}: ${counts[b]} ${label.toLowerCase()}`} className={`${BUCKET_BG[b]} min-w-1 transition-opacity last:rounded-r hover:opacity-80`} style={{ flexGrow: counts[b], flexBasis: 0 }} />
              ))}
            </div>
          </div>
        ))}
      </div>
      <table className="mt-4 w-full max-w-xl text-[0.95rem] sm:ml-28">
        <thead className="text-sm text-muted">
          <tr><th className="text-left font-normal">Highest stage</th><th className="text-right font-normal">Companies</th><th className="text-right font-normal">Assets</th></tr>
        </thead>
        <tbody>
          {STAGE_BUCKETS.map((b) => (
            <tr key={b}>
              <th scope="row" className="py-1 text-left font-normal"><span aria-hidden className={`${BUCKET_BG[b]} mr-2 inline-block size-3 rounded-xs`} />{b}</th>
              <td className="num text-right">{companies[b]}</td>
              <td className="num text-right">{assets[b]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

