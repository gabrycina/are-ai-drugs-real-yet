"use client";

import { useEffect, useRef } from "react";
import { STAGE_RANK, type Asset, type Company } from "@/lib/schema";
import { SITE, disputeUrl } from "@/lib/site";
import { day, usd, words } from "@/lib/view";
import { StageMark } from "./StageMark";

const NOTE_URL = /https?:\/\/\S+/;

export function CompanyDrawer({ company: c, assets, onClose }: { company: Company; assets: Asset[]; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (!ref.current?.open) ref.current?.showModal(); }, []);
  const sorted = [...assets].sort((a, b) => STAGE_RANK[b.stage] - STAGE_RANK[a.stage] || a.name.localeCompare(b.name));
  const noteUrl = c.notes.match(NOTE_URL)?.[0];
  const noteText = c.notes.replace(NOTE_URL, "").replace(/:\s*$/, ".").trim();

  return (
    <dialog ref={ref} className="drawer overflow-y-auto bg-white" aria-labelledby="drawer-title"
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="min-h-full p-5 sm:p-8">
        <div className="flex items-start justify-between gap-4">
          <h2 id="drawer-title" className="font-serif text-3xl font-semibold leading-tight">{c.name}</h2>
          <button className="-mr-2 h-11 shrink-0 cursor-pointer rounded px-3 hover:bg-wash" onClick={onClose}>Close</button>
        </div>

        <dl className="mt-6 grid grid-cols-2 gap-x-6 gap-y-4 border-y border-rule py-5 sm:grid-cols-3">
          <Fact label="Highest stage">{c.highest_stage}</Fact>
          <Fact label="Founded"><span className="num">{c.founded_year}</span></Fact>
          <Fact label="Headquarters">{c.hq_country}</Fact>
          <Fact label="Status">{c.status}{c.ticker && ` (${c.ticker})`}</Fact>
          <Fact label="Modality focus">{c.ai_modality_focus}</Fact>
          <Fact label="Total funding">
            {c.total_funding_usd && c.funding_source_url
              ? <><a className="num link" href={c.funding_source_url}>{usd(c.total_funding_usd)}</a> <span className="text-sm text-muted">as of {day(c.funding_as_of)}</span></>
              : <span className="text-muted">Unverified</span>}
          </Fact>
        </dl>
        <div className="mt-4 space-y-1 text-[0.95rem] text-muted">
          {c.status_note && <p>{c.status_note}. {noteUrl && !noteText && <a className="link" href={noteUrl}>Source</a>}</p>}
          {noteText && <p>{noteText} {noteUrl && <a className="link" href={noteUrl}>Source</a>}</p>}
          {c.funding_note && <p>Funding: {c.funding_note}</p>}
        </div>
        <p className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
          <a className="link" href={disputeUrl(c.name)}>Dispute or submit a receipt</a>
          <a className="link" href={SITE.x}>Reply to {SITE.handle} on X</a>
          <a className="link" href={c.website}>Company website</a>
        </p>

        <h3 className="mt-10 font-serif text-xl font-semibold">Drug assets ({assets.length})</h3>
        {assets.length === 0 && <p className="mt-2 text-muted">No interventional trials found for this company on ClinicalTrials.gov. It may still have undisclosed or partner-run programmes.</p>}
        <ul>
          {sorted.map((a) => (
            <li key={a.asset_id} className="border-b border-rule py-6">
              <div className="gap-6 sm:flex sm:justify-between">
                <div>
                  <h4 className="text-lg font-semibold">{a.name}</h4>
                  <p className="text-muted">{a.indication}</p>
                </div>
                <div className="mt-3 w-40 shrink-0 sm:mt-0"><StageMark stage={a.stage} /></div>
              </div>
              <p className="mt-3 flex flex-wrap gap-2 text-sm">
                <span className="rounded bg-wash px-2 py-1">{a.ai_attribution}{a.attribution_basis === "Provisional" && <span className="text-muted"> (provisional)</span>}</span>
                <span className="rounded bg-wash px-2 py-1">{a.modality}</span>
                <span className="rounded bg-wash px-2 py-1">{a.verification_level}</span>
              </p>
              {a.partner && <p className="mt-3 text-[0.95rem]">Partner: {a.partner}</p>}
              {a.approval && (
                <p className="mt-3 text-[0.95rem]">
                  FDA approved {day(a.approval.approval_date)} as {a.approval.brand_name} ({a.approval.sponsor_name}), <a className="link" href={a.approval.source_url}>{a.approval.application_number}</a>
                </p>
              )}
              {a.stage_override && <p className="mt-3 text-[0.95rem]">{a.stage_override.reason}. <a className="link" href={a.stage_override.source_url}>Source</a></p>}
              {a.trials.length > 0 && (
                <details className="mt-3" open={a.trials.length <= 4}>
                  <summary className="cursor-pointer py-1 text-[0.95rem]">{a.trials.length} registered {a.trials.length === 1 ? "trial" : "trials"}</summary>
                  <ul className="mt-1 space-y-3">
                    {[...a.trials].sort((x, y) => (y.start_date ?? "").localeCompare(x.start_date ?? "")).map((t) => (
                      <li key={t.nct_id} className="text-[0.95rem]">
                        <a className="num link" href={`https://clinicaltrials.gov/study/${t.nct_id}`}>{t.nct_id}</a> {t.title}
                        <span className="block text-sm text-muted">
                          {[t.stage ?? "No phase", words(t.overall_status), t.enrollment !== null && `${t.enrollment.toLocaleString("en-US")} people`, t.primary_completion_date && `primary completion ${day(t.primary_completion_date)}${t.primary_completion_type === "ESTIMATED" ? " (est.)" : ""}`].filter(Boolean).join(", ")}
                        </span>
                      </li>
                    ))}
                  </ul>
                </details>
              )}
              <p className="mt-3 text-sm text-muted">Last verified <span className="num">{day(a.last_verified_at)}</span></p>
            </li>
          ))}
        </ul>
      </div>
    </dialog>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return <div><dt className="text-sm text-muted">{label}</dt><dd className="mt-0.5">{children}</dd></div>;
}
