import Link from "next/link";
import { ctgovUrl } from "@/lib/derive";
import { assets, rows } from "@/lib/data";
import type { Asset, Company, Trial } from "@/lib/schema";
import { SITE, disputeUrl } from "@/lib/site";
import { byStage } from "@/lib/text";
import { companyShareText, day, statusLabel, usd, words } from "@/lib/view";
import { Share } from "./Share";
import { StageMark } from "./StageMark";

export function Facts({ facts }: { facts: [string, React.ReactNode][] }) {
  return (
    <dl className="grid grid-cols-2 gap-4 border-y border-rule py-4 sm:grid-cols-3">
      {facts.map(([label, value]) => (
        <div key={label}><dt className="text-sm text-muted">{label}</dt><dd>{value}</dd></div>
      ))}
    </dl>
  );
}

/** `heading` is the level for the drug list: h2 on the company's own page, h3 in the panel over the table. */
export function CompanyDetail({ company: c, heading: Heading }: { company: Company; heading: "h2" | "h3" }) {
  const own = assets.filter((a) => a.company_id === c.id).sort(byStage);
  const Name = Heading === "h2" ? "h3" : "h4";
  return (
    <>
      <Facts facts={[
        ["Highest stage", c.highest_stage],
        ["Status", c.ticker ?? words(statusLabel(c))],
        ["Founded", <span key="f" className="num">{c.founded_year}</span>],
        ["Headquarters", c.hq_country],
        ["Focus", c.ai_modality_focus],
        ["Funding", c.total_funding_usd && c.funding_source_url
          ? <a key="u" className="num link" href={c.funding_source_url}>{usd(c.total_funding_usd)}</a>
          : <span key="u" className="text-muted">No source</span>],
      ]} />
      <div className="space-y-1 pt-4 text-sm text-muted empty:hidden">
        {(c.status_note || c.notes) && (
          <p>{c.status_note && `${c.status_note}. `}{c.notes} {c.status_source_url && <a className="link" href={c.status_source_url}>Source</a>}</p>
        )}
        {c.funding_note && <p>Funding as of {day(c.funding_as_of)}. {c.funding_note}.</p>}
      </div>
      <Share className="mt-4" url={`${SITE.url}/company/${c.id}`} text={companyShareText(rows.find((r) => r.id === c.id)!)} />
      <p className="mt-2 flex flex-wrap gap-x-6">
        <a className="link tap" href={disputeUrl(c.name)}>Dispute or submit a receipt</a>
        <a className="link tap" href={SITE.x}>Reply to {SITE.handle}</a>
        <a className="link tap" href={c.website}>Website</a>
      </p>

      <Heading className="mt-10 border-b border-ink pb-2 font-display text-lg font-medium">{own.length || "No"} {own.length === 1 ? "drug" : "drugs"}</Heading>
      {own.length === 0 && <p className="mt-4 text-muted">ClinicalTrials.gov lists no interventional trials for this company. Undisclosed or partner-run programmes may exist.</p>}
      <ul>
        {own.map((a) => (
          <li key={a.asset_id} className="space-y-2 border-b border-rule py-6">
            <div className="gap-6 sm:flex sm:justify-between">
              <div>
                <Name className="font-semibold"><Link className="link" href={`/drug/${a.asset_id}`} prefetch={false}>{a.name}</Link></Name>
                <p className="text-muted">{a.indication}{a.partner && `, with ${a.partner}`}</p>
              </div>
              <div className="mt-2 w-40 shrink-0 sm:mt-0"><StageMark stage={a.stage} /></div>
            </div>
            <p className="text-sm">
              <span className="mr-2 inline-block rounded-sm border border-rule px-2 py-1">{a.ai_attribution}{a.attribution_basis === "Provisional" && " (provisional)"}</span>
              <span className="text-muted">{a.modality}. {a.verification_level} {day(a.last_verified_at)}.</span>
            </p>
            {a.attribution_source_url && <p>{a.attribution_note ?? "AI's role checked."} <a className="link" href={a.attribution_source_url}>Source</a></p>}
            <Verdict asset={a} />
            {a.trials.length > 0 && (
              <details open={a.trials.length <= 4}>
                <summary className="tap cursor-pointer">{a.trials.length} {a.trials.length === 1 ? "trial" : "trials"}</summary>
                <Trials trials={a.trials} />
              </details>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}

/** The approval, or the reason a stage differs from the registry. */
export function Verdict({ asset: a }: { asset: Asset }) {
  return (
    <>
      {a.approval && (
        <p>FDA approved {day(a.approval.approval_date)} as {a.approval.brand_name}, <a className="num link" href={a.approval.source_url}>{a.approval.application_number}</a></p>
      )}
      {a.stage_override && <p>{a.stage_override.reason}. <a className="link" href={a.stage_override.source_url}>Source</a></p>}
    </>
  );
}

export function Trials({ trials }: { trials: Trial[] }) {
  return (
    <ul className="space-y-4">
      {[...trials].sort((x, y) => (y.start_date ?? "").localeCompare(x.start_date ?? "")).map((t) => (
        <li key={t.nct_id}>
          <a className="num link" href={ctgovUrl(t.nct_id)}>{t.nct_id}</a> {t.title}
          <p className="text-sm text-muted">{trialFacts(t)}</p>
        </li>
      ))}
    </ul>
  );
}

function trialFacts(t: Trial): string {
  return [
    t.stage ?? "No phase",
    words(t.overall_status),
    t.enrollment !== null && `${t.enrollment.toLocaleString("en-US")} people`,
    t.primary_completion_date && `primary completion ${day(t.primary_completion_date)}${t.primary_completion_type === "ESTIMATED" ? " (est.)" : ""}`,
  ].filter(Boolean).join(", ");
}
