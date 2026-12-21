import type { Metadata } from "next";
import Link from "next/link";
import { changelog, companies } from "@/lib/data";
import type { ChangeEvent } from "@/lib/schema";
import { day } from "@/lib/view";

export const metadata: Metadata = {
  title: "Clinical moves",
  description: "Phase changes, trial completions, terminations and approvals across AI-first drug companies, newest first.",
};

/** Links the trial ID where it appears in the sentence instead of repeating it underneath. */
function Summary({ e, name }: { e: ChangeEvent; name: string }) {
  const rest = e.summary.startsWith(name) ? e.summary.slice(name.length) : `: ${e.summary}`;
  const at = e.nct_id ? rest.indexOf(e.nct_id) : -1;
  return (
    <p className={e.type === "approval" ? "font-semibold" : undefined}>
      <Link className="link" href={`/company/${e.company_id}`} prefetch={false}>{name}</Link>
      {e.nct_id && at >= 0
        ? <>{rest.slice(0, at)}<a className="num link" href={e.source_url}>{e.nct_id}</a>{rest.slice(at + e.nct_id.length)}</>
        : <>{rest}. <a className="link" href={e.source_url}>Source</a></>}
    </p>
  );
}

export default function Changelog() {
  const names = new Map(companies.map((c) => [c.id, c.name]));
  const months = Map.groupBy(changelog, (e) => e.date.slice(0, 7));
  const began = changelog.reduce((min, e) => (e.detected_at < min ? e.detected_at : min), changelog[0].detected_at);
  return (
    <div className="max-w-3xl py-10 sm:py-16">
      <h1 className="font-display text-2xl font-medium">Clinical moves</h1>
      <p className="mt-4 text-lg text-muted">
        Daily tracking began {day(began)}. Earlier entries are rebuilt from registry and FDA dates.
      </p>
      <p className="flex gap-6"><a className="link tap" href="/feed.xml">RSS</a><a className="link tap" href="/feed.json">JSON feed</a></p>
      {[...months].map(([month, events]) => (
        <section key={month} className="mt-8">
          <h2 className="border-b border-ink pb-2 font-display text-lg font-medium">{day(month)}</h2>
          <ol>
            {events.map((e) => (
              <li key={e.id} className="gap-6 border-b border-rule py-4 sm:flex">
                <time className="num block w-28 shrink-0 text-sm leading-6 text-muted" dateTime={e.date}>{day(e.date)}</time>
                <Summary e={e} name={names.get(e.company_id)!} />
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
