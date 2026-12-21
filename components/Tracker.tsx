"use client";

import Link, { useLinkStatus } from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useMemo, useSyncExternalStore } from "react";
import { ATTRIBUTIONS, MODALITIES } from "@/lib/constants";
import { STAGE_BUCKETS, baselineStageAt } from "@/lib/derive";
import { COHORTS, disputeUrl } from "@/lib/site";
import { DEFAULT_VIEW, parseView, viewUrl, type SortKey, type View } from "@/lib/url-state";
import { inCohort, selectRows, summarize, usd, type Drug, type Row } from "@/lib/view";
import { Opening } from "./Opening";
import { StageMark } from "./StageMark";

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

export function Tracker({ rows, drugs, year, share }: { rows: Row[]; drugs: Drug[]; year: number; share: React.ReactNode }) {
  const [view, update] = useView();
  const s = useMemo(() => summarize(rows.filter((r) => inCohort(r, view.cohort))), [rows, view.cohort]);
  const inScene = useMemo(() => drugs.filter((d) => inCohort(d, view.cohort)), [drugs, view.cohort]);
  const shown = useMemo(() => selectRows(rows, view), [rows, view]);
  const clear = () => update({ q: "", stage: "", role: "", modality: "", owner: "" });
  const filtered = view.q || view.stage || view.role || view.modality || view.owner;

  return (
    <>
      <Opening drugs={inScene} hrefFor={(id) => viewUrl(view, `/company/${id}`)} share={share} figures={
        <dl aria-label="Key figures" className="mt-16 grid grid-cols-3 gap-x-4 sm:gap-x-6">
          <Figure value={String(s.companies)} label="Companies" />
          <Figure value={s.funded ? usd(s.capital) : "None"} label={`Sourced funding, ${s.funded} companies`} />
          <Figure value={String(s.generativeApproved)} label="AI-designed approvals" />
        </dl>
      }>
        <div role="group" aria-label="Company cohort" className="inline-flex rounded-sm border border-paper/40">
          {COHORTS.map((c) => (
            <button key={c.id} aria-pressed={view.cohort === c.id} onClick={() => update({ cohort: c.id })} className="btn px-4 aria-pressed:bg-paper aria-pressed:text-ink">{c.label}</button>
          ))}
        </div>
      </Opening>

      <section className="mt-6" aria-labelledby="companies">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6">
          <h2 id="companies" className="font-display text-xl font-medium">Companies</h2>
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
                <th scope="row" className="py-3 pr-4 font-normal max-sm:wrap-anywhere">
                  <div className="flex gap-2 max-[359px]:flex-col max-[359px]:gap-1 sm:gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element -- already the size it is shown at */}
                    <img src={`/logos/${r.id}.webp`} alt="" width={32} height={32} loading="lazy" className="logo mt-0.5 size-6 sm:mt-1 sm:size-8" />
                    <div className="min-w-0">
                      <CompanyLink row={r} view={view} />
                      <span className="block text-sm text-muted">{r.country}, {r.status}</span>
                    </div>
                  </div>
                </th>
                <td className="py-3 pr-4"><StageMark stage={r.stage} baseline={view.baseline ? baselineStageAt(year - r.founded) : undefined} />{r.lead && <p className="mt-1 text-sm text-muted lg:hidden">Designed by {r.lead.designer}{!r.lead.checked && " (unchecked)"}</p>}</td>
                <td className="hidden max-w-xs py-3 pr-6 md:table-cell">
                  {r.lead ? <><Link prefetch={false} className="link relative z-10" href={`/drug/${r.lead.id}`}>{r.lead.name}</Link><span className="block text-sm text-muted">{r.lead.indication}{r.lead.partner && `, with ${r.lead.partner}`}</span></> : <span className="text-muted">No registered trials</span>}
                </td>
                <td className="hidden whitespace-nowrap py-3 pr-6 lg:table-cell">{r.lead && <><span className="block first-letter:uppercase">{r.lead.designer}</span><span className="block text-sm text-muted">{r.lead.checked ? "Checked" : "Unchecked"}</span></>}</td>
                <td className="num hidden py-3 pr-6 text-right sm:table-cell">{r.assets}</td>
                <td className="num hidden py-3 pr-6 text-right lg:table-cell">{r.founded}</td>
                <td className="hidden py-3 pr-6 text-right sm:table-cell">
                  {r.funding && r.fundingUrl ? <a className="num link relative z-10" href={r.fundingUrl}>{usd(r.funding)}</a> : <span className="whitespace-nowrap text-sm text-muted">No source</span>}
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
      {row.name.split(/(?<=:)/).map((part) => <Fragment key={part}>{part}<wbr /></Fragment>)}<Pending />
    </Link>
  );
}

/** The row dims while it opens (globals.css). Visible words here would wrap the name and move the table. */
function Pending() {
  const { pending } = useLinkStatus();
  return pending ? <span role="status" className="sr-only">Opening</span> : null;
}

function Figure({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex flex-col-reverse justify-end">
      <dt className="text-sm">{label}</dt>
      <dd className="num text-2xl">{value}</dd>
    </div>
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
