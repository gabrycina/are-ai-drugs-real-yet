import { Moves } from "@/components/Moves";
import { changelog } from "@/lib/data";
import { pageMetadata } from "@/lib/metadata";
import { day } from "@/lib/view";

export const metadata = pageMetadata({
  title: "AI drug trial news: approvals, new phases, stopped trials",
  description: "Every approval, new trial, completed trial and dropped drug across AI-first drug companies, newest first, each linked to its source.",
  path: "/changelog",
});

export default function Changelog() {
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
          <Moves events={events} />
        </section>
      ))}
    </div>
  );
}
