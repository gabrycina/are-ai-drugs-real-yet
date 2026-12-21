import Link from "next/link";
import { areaGroups, stageGroups } from "@/lib/groups";
import type { Asset } from "@/lib/schema";
import { DrugTable } from "./DrugTable";

/** The drugs index and each of its lists share one layout: links to every list, then the table. */
export function DrugList({ title, intro, drugs, current }: { title: string; intro: string; drugs: Asset[]; current?: string }) {
  const all = { slug: "", label: "All" };
  return (
    <div className="py-10 sm:py-16">
      <h1 className="text-balance font-display text-2xl font-medium">{title}</h1>
      <p className="mt-4 max-w-3xl text-lg text-muted">{intro}</p>
      <nav aria-label="Drug lists" className="mt-6 flex flex-wrap gap-x-6">
        {[all, ...stageGroups, ...areaGroups].map((g) => {
          const here = (current ?? "") === g.slug;
          return <Link key={g.slug} prefetch={false} href={g.slug ? `/drugs/${g.slug}` : "/drugs"} aria-current={here ? "page" : undefined} className={`tap ${here ? "font-semibold" : "link"}`}>{g.label}</Link>;
        })}
      </nav>
      <div className="mt-6"><DrugTable drugs={drugs} /></div>
    </div>
  );
}
