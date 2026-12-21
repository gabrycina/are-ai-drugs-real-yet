"use client";

import Link, { useLinkStatus } from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useSyncExternalStore } from "react";
import { ATTRIBUTIONS, MODALITIES } from "@/lib/constants";
import { STAGE_BUCKETS, baselineStageAt, type StageBucket } from "@/lib/derive";
import { COHORTS, disputeUrl } from "@/lib/site";
import { DEFAULT_VIEW, parseView, viewUrl, type SortKey, type View } from "@/lib/url-state";
import { inCohort, selectRows, summarize, usd, type Drug, type Row } from "@/lib/view";
import { Opening } from "./Opening";
import { BUCKET_BG, StageMark } from "./StageMark";

const listeners = new Set<() => void>();
function subscribe(notify: () => void) {
  listeners.add(notify);
  // Catches router links and back/forward; the listener set covers browsers without the Navigation API.
  const nav = (window as { navigation?: EventTarget }).navigation;
  nav?.addEventListener("currententrychange", notify);
  window.addEventListener("popstate", notify);
  return () => {
    listeners.delete(notify);
    nav?.removeEventListener("currententrychange", notify);
    window.removeEventListener("popstate", notify);
  };
}

function useView(): [View, (patch: Partial<View>) => void] {
  const search = useSyncExternalStore(subscribe, () => location.search, () => "");
  const view = useMemo(() => parseView(search), [search]);
  const update = (patch: Partial<View>) => {
    history.replaceState(null, "", viewUrl({ ...view, ...patch }, location.pathname));
    listeners.forEach((notify) => notify());
  };
  return [view, update];
}

export function Tracker({ rows, drugs, year }: { rows: Row[]; drugs: Drug[]; year: number }) {
  const [view, update] = useView();
  const s = useMemo(() => summarize(rows.filter((r) => inCohort(r, view.cohort))), [rows, view.cohort]);
  const inScene = useMemo(() => drugs.filter((d) => inCohort(d, view.cohort)), [drugs, view.cohort]);
  const shown = useMemo(() => selectRows(rows, view), [rows, view]);
  const clear = () => update({ q: "", stage: "", role: "", modality: "", owner: "" });
  const filtered = view.q || view.stage || view.role || view.modality || view.owner;

  return (
    <>
      <Opening drugs={inScene} companies={s.companies} hrefFor={(id) => viewUrl(view, `/company/${id}`)}>
        <div role="group" aria-label="Company cohort" className="inline-flex rounded-sm border border-ink">
          {COHORTS.map((c) => (
            <button key={c.id} aria-pressed={view.cohort === c.id} onClick={() => update({ cohort: c.id })} className="btn px-4 aria-pressed:bg-ink aria-pressed:text-paper">{c.label}</button>
          ))}
        </div>
      </Opening>

      <section aria-label="Key figures" className="mt-10 border-y border-ink py-6">
        <dl className="grid grid-cols-3 gap-x-4 sm:gap-x-6">
          <Figure value={String(s.companies)} label="Companies tracked" />
          <Figure value={s.funded ? usd(s.capital) : "None"} label={`Verified capital, ${s.funded} ${s.funded === 1 ? "company" : "companies"} sourced`} />
          <Figure value={String(s.generativeApproved)} label="Pure generative-AI approvals" />
        </dl>
        <StageBar counts={s.stages} />
      </section>

      <section className="mt-16" aria-labelledby="companies">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6">
          <h2 id="companies" className="font-serif text-xl font-semibold">Companies</h2>
          <p className="flex gap-x-4 text-sm">
            <a className="link tap" href="/export/companies.csv" download>Companies CSV</a>
            <a className="link tap" href="/export/assets.csv" download>Drugs CSV</a>
            <a className="link tap" href="/export/dataset.json" download>JSON</a>
          </p>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2 lg:flex">
          <input type="search" aria-label="Search" placeholder="Company, drug, disease, NCT ID" value={view.q} onChange={(e) => update({ q: e.target.value })} className="field col-span-2 lg:w-72" />
          <Select label="Any stage" value={view.stage} set={(stage) => update({ stage })} options={STAGE_BUCKETS} />
          <Select label="Any AI role" value={view.role} set={(role) => update({ role })} options={ATTRIBUTIONS} />
          <Select label="Any modality" value={view.modality} set={(modality) => update({ modality })} options={MODALITIES} />
          <Select label="Public or private" value={view.owner} set={(owner) => update({ owner })} options={["public", "private"]} />
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-x-6">
          <p className="flex items-center gap-4 text-sm text-muted">
            <span className="tap" aria-live="polite">{shown.length} of {s.companies}</span>
            {filtered && <button className="btn link" onClick={clear}>Clear filters</button>}
          </p>
          <label className="tap cursor-pointer gap-2">
            <input type="checkbox" className="size-4 accent-ink" checked={!!view.baseline} onChange={(e) => update({ baseline: e.target.checked ? "1" : "" })} />
            Compare with pharma baseline
          </label>
        </div>
        {view.baseline && (
          <p className="max-w-3xl pb-4 text-muted">
            New drugs take about 10 to 13 years from discovery to approval. Each diamond marks where a typical successful programme would be at that company&rsquo;s age. <Link className="link" href="/methodology#baseline">Assumptions</Link>
          </p>
        )}

        {shown.length === 0 ? <p className="border-t border-ink py-10">No companies match.</p> : (
        <table className="w-full text-left">
          <thead className="border-b border-ink text-sm text-muted">
            <tr>
              <SortHead k="name" view={view} update={update}>Company</SortHead>
              <SortHead k="stage" view={view} update={update} className="w-28 min-[360px]:w-36 sm:w-56">Stage</SortHead>
              <th scope="col" className="hidden pr-6 font-normal md:table-cell">Lead drug</th>
              <th scope="col" className="hidden pr-6 font-normal lg:table-cell">Designed by</th>
              <SortHead k="assets" view={view} update={update} className="hidden text-right sm:table-cell">Drugs</SortHead>
              <SortHead k="founded" view={view} update={update} className="hidden text-right lg:table-cell">Founded</SortHead>
              <SortHead k="funding" view={view} update={update} className="hidden text-right sm:table-cell">Funding</SortHead>
              <th scope="col"><span className="sr-only">Corrections</span></th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <tr key={r.id} className="relative border-b border-rule align-top transition-colors hover:bg-rule/30">
                <th scope="row" className="py-3 pr-4 font-normal max-[359px]:wrap-anywhere">
                  <CompanyLink row={r} view={view} />
                  <span className="block text-sm text-muted">{r.country}, {r.status}</span>
                </th>
                <td className="py-3 pr-4"><StageMark stage={r.stage} baseline={view.baseline ? baselineStageAt(year - r.founded) : undefined} />{r.lead && <p className="mt-1 text-sm text-muted lg:hidden">Designed by {r.lead.designer}{!r.lead.checked && " (unchecked)"}</p>}</td>
                <td className="hidden max-w-xs py-3 pr-6 md:table-cell">
                  {r.lead ? <>{r.lead.name}<span className="block text-sm text-muted">{r.lead.indication}{r.lead.partner && `, with ${r.lead.partner}`}</span></> : <span className="text-muted">No registered trials</span>}
                </td>
                <td className="hidden whitespace-nowrap py-3 pr-6 lg:table-cell">{r.lead && <><span className="block first-letter:uppercase">{r.lead.designer}</span><span className="block text-sm text-muted">{r.lead.checked ? "Checked" : "Unchecked"}</span></>}</td>
                <td className="num hidden py-3 pr-6 text-right sm:table-cell">{r.assets}</td>
                <td className="num hidden py-3 pr-6 text-right lg:table-cell">{r.founded}</td>
                <td className="hidden py-3 pr-6 text-right sm:table-cell">
                  {r.funding && r.fundingUrl ? <a className="num link relative z-10" href={r.fundingUrl}>{usd(r.funding)}</a> : <span className="text-sm text-muted">Unverified</span>}
                </td>
                <td className="pt-0.5 text-right"><a className="link tap relative z-10 text-sm" aria-label={`Dispute or submit a receipt for ${r.name}`} href={disputeUrl(r.name)}>Dispute</a></td>
              </tr>
            ))}
          </tbody>
        </table>
        )}
      </section>
    </>
  );
}

/** The link stretches over its whole row. It is a real link, so open-in-new-tab and copy-link work. */
function CompanyLink({ row, view }: { row: Row; view: View }) {
  const router = useRouter();
  const href = viewUrl(view, `/company/${row.id}`);
  const prefetch = () => router.prefetch(href);
  return (
    <Link href={href} prefetch={false} scroll={false} onPointerEnter={prefetch} onFocus={prefetch}
      className="font-semibold after:absolute after:inset-0 hover:text-link">
      {row.name}<Pending />
    </Link>
  );
}

function Pending() {
  const { pending } = useLinkStatus();
  return pending ? <span role="status" className="ml-2 font-normal text-muted">Opening…</span> : null;
}

function Figure({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex flex-col-reverse justify-end">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="num text-xl">{value}</dd>
    </div>
  );
}

function StageBar({ counts }: { counts: Record<StageBucket, number> }) {
  return (
    <figure className="mt-6">
      <p className="mb-2 text-sm text-muted">Companies by highest stage</p>
      <div className="flex h-8 gap-0.5" aria-hidden>
        {STAGE_BUCKETS.map((b) => counts[b] > 0 && <div key={b} title={`${b}: ${counts[b]}`} className={`${BUCKET_BG[b]} min-w-1`} style={{ flexGrow: counts[b], flexBasis: 0 }} />)}
      </div>
      <figcaption>
        <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-1">
          {STAGE_BUCKETS.map((b) => (
            <li key={b} className="flex items-center gap-2"><span aria-hidden className={`${BUCKET_BG[b]} size-3`} />{b} <span className="num">{counts[b]}</span></li>
          ))}
        </ul>
      </figcaption>
    </figure>
  );
}

function Select({ label, value, set, options }: { label: string; value: string; set: (v: string) => void; options: readonly string[] }) {
  return (
    <select aria-label={label} value={value} onChange={(e) => set(e.target.value)} className="field">
      <option value="">{label}</option>
      {options.map((o) => <option key={o} value={o}>{o[0].toUpperCase() + o.slice(1)}</option>)}
    </select>
  );
}

function SortHead({ k, view, update, className = "", children }: { k: SortKey; view: View; update: (p: Partial<View>) => void; className?: string; children: string }) {
  const active = view.sort === k;
  const desc = view.dir === "desc";
  const next = active ? (desc ? "asc" : "desc") : k === "name" ? "asc" : DEFAULT_VIEW.dir;
  return (
    <th scope="col" aria-sort={active ? (desc ? "descending" : "ascending") : undefined} className={`font-normal ${className.includes("text-right") ? "pr-6" : "pr-4"} ${className}`}>
      <button className="btn relative" onClick={() => update({ sort: k, dir: next })}>{children}{active && <span aria-hidden className="absolute left-full pl-1">{desc ? "↓" : "↑"}</span>}</button>
    </th>
  );
}
