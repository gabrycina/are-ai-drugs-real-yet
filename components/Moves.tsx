import Link from "next/link";
import { assets, companies } from "@/lib/data";
import type { ChangeEvent } from "@/lib/schema";
import { day } from "@/lib/view";
import { CompanyLink } from "./CompanyLink";

const companyNames = new Map(companies.map((c) => [c.id, c.name]));
const drugIds = new Set(assets.map((a) => a.asset_id));

/** Dated changes, newest first. Links the trial ID where it appears in the sentence instead of repeating it underneath. */
export function Moves({ events }: { events: ChangeEvent[] }) {
  return (
    <ol>
      {events.map((e) => (
        <li key={e.id} className="gap-6 border-b border-rule py-4 sm:flex">
          <time className="num block w-28 shrink-0 text-sm leading-6 text-muted" dateTime={e.date}>{day(e.date)}</time>
          <Summary e={e} name={companyNames.get(e.company_id)!} />
        </li>
      ))}
    </ol>
  );
}

function Summary({ e, name }: { e: ChangeEvent; name: string }) {
  let rest = e.summary.startsWith(name) ? e.summary.slice(name.length) : `: ${e.summary}`;
  // "Company · Drug: what happened": the drug has its own page.
  const drug = e.asset_id && drugIds.has(e.asset_id) ? /^ · ([^:]+)(?=:)/.exec(rest)?.[1] : undefined;
  if (drug) rest = rest.slice(3 + drug.length);
  const at = e.nct_id ? rest.indexOf(e.nct_id) : -1;
  return (
    <p className={e.type === "approval" ? "font-semibold" : undefined}>
      <CompanyLink id={e.company_id}>{name}</CompanyLink>
      {drug && <> · <Link className="link" href={`/drug/${e.asset_id}`} prefetch={false}>{drug}</Link></>}
      {e.nct_id && at >= 0
        ? <>{rest.slice(0, at)}<a className="num link" href={e.source_url}>{e.nct_id}</a>{rest.slice(at + e.nct_id.length)}</>
        : <>{rest}. <a className="link" href={e.source_url}>Source</a></>}
    </p>
  );
}
