import type { Metadata } from "next";
import Link from "next/link";
import { changelog, companies } from "@/lib/data";
import type { ChangeEvent } from "@/lib/schema";
import { day } from "@/lib/view";

export const metadata: Metadata = {
  title: "Clinical moves",
  description: "Phase changes, trial completions, terminations and approvals across AI-first drug companies, newest first.",
};

const LABEL: Record<ChangeEvent["type"], string> = {
  phase_change: "Phase change",
  status_change: "Status change",
  completion_date_change: "Date moved",
  trial_registered: "New trial",
  trial_completed: "Trial completed",
  trial_stopped: "Trial stopped",
  approval: "FDA approval",
  highest_stage_change: "New highest stage",
  asset_added: "Asset added",
  correction: "Correction",
};

export default function Changelog() {
  const names = new Map(companies.map((c) => [c.id, c.name]));
  const months = Map.groupBy(changelog, (e) => e.date.slice(0, 7));
  return (
    <div className="max-w-4xl py-12">
      <h1 className="font-serif text-4xl font-semibold">Clinical moves</h1>
      <p className="mt-3 max-w-2xl text-lg text-muted">
        What changed in the registry, newest first. Subscribe by <a className="link" href="/feed.xml">RSS</a> or <a className="link" href="/feed.json">JSON feed</a>.
      </p>
      <p className="mt-2 max-w-2xl text-muted">
        Daily change detection began at launch. Earlier entries come from dates in the public record and are marked “from registry dates”.
      </p>
      {[...months].map(([month, events]) => (
        <section key={month} className="mt-10">
          <h2 className="border-b border-ink pb-2 font-serif text-xl font-semibold">{day(month)}</h2>
          <ol>
            {events.map((e) => (
              <li key={e.id} className="grid gap-x-6 gap-y-1 border-b border-rule py-4 sm:grid-cols-[7.5rem_1fr]">
                <time className="num text-sm text-muted sm:pt-0.5" dateTime={e.date}>{day(e.date)}</time>
                <div>
                  <p className={e.type === "approval" ? "font-semibold" : ""}>{e.summary}</p>
                  <p className="mt-1 flex flex-wrap gap-x-4 text-sm text-muted">
                    <span>{LABEL[e.type]}</span>
                    <Link className="link" href={`/?company=${e.company_id}`}>{names.get(e.company_id)}</Link>
                    <a className="link" href={e.source_url}>{e.nct_id ?? "Source"}</a>
                    {e.origin === "seed-reconstruction" && <span>from registry dates</span>}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}
