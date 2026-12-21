import Link from "next/link";
import { CompanyLink } from "@/components/CompanyLink";
import { assets, companies, sync } from "@/lib/data";
import { inTrials, stageGroups } from "@/lib/groups";
import { pageMetadata } from "@/lib/metadata";
import { byStage, shortName } from "@/lib/text";
import { day } from "@/lib/view";

export const metadata = pageMetadata({
  title: "Has an AI-designed drug been approved? Short answers",
  description: "How many AI drugs are in trials, which are in Phase 3, whether the FDA has approved one, and how many were dropped. Counted from public records.",
  path: "/answers",
});

const list = (slug: string) => stageGroups.find((g) => g.slug === slug)!.drugs;
const approved = list("approved"), phase3 = list("phase-3"), dropped = list("dropped"), byAi = list("designed-by-ai");
const approvedByAi = approved.filter((a) => byAi.includes(a));
const lead = [...byAi].sort(byStage)[0];
const ranked = companies.map((c) => ({ c, n: assets.filter((a) => a.company_id === c.id).length })).sort((x, y) => y.n - x.n || x.c.name.localeCompare(y.c.name, "en")).slice(0, 5);

const Drug = ({ id, children }: { id: string; children: React.ReactNode }) => <Link className="link" href={`/drug/${id}`}>{children}</Link>;
const Names = ({ drugs }: { drugs: typeof assets }) => drugs.map((a, i) => <span key={a.asset_id}>{i > 0 && ", "}<Drug id={a.asset_id}>{shortName(a)}</Drug></span>);

export default function Answers() {
  return (
    <div className="prose py-10 sm:py-16">
      <h1 className="font-display text-2xl font-medium">Short answers</h1>
      <p className="mt-4 text-lg text-muted">Counted from the {assets.length} drugs and {companies.length} companies tracked here, as of {day(sync.last_synced_at)}.</p>

      <h2>Has the FDA approved an AI-designed drug?</h2>
      <p>{approvedByAi.length ? <>Yes: <Names drugs={approvedByAi} />.</> : <strong>Not one whose molecule came from generative AI.</strong>} {approved.length > 0 && <>{approved.length === 1 ? "One drug from an AI-first company has" : `${approved.length} drugs from AI-first companies have`} been approved: <Names drugs={approved} />.{!approvedByAi.length && " People designed it, with computer simulation."}</>}</p>

      <h2>What is the most advanced drug designed by AI?</h2>
      <p><Drug id={lead.asset_id}>{lead.name}</Drug>, for {lead.indication}. It is in {lead.stage}. <Link className="link" href="/drugs/designed-by-ai">All {byAi.length}</Link></p>

      <h2>How many AI drugs are in clinical trials?</h2>
      <p>{inTrials.length} have started human trials and are neither approved nor dropped. <Link className="link" href="/drugs">Full list</Link></p>

      <h2>Which AI drugs are in Phase 3?</h2>
      <p><Names drugs={[...phase3].sort(byStage)} />. <Link className="link" href="/drugs/phase-3">Details</Link></p>

      <h2>How many have been dropped?</h2>
      <p>{dropped.length}, counting only those with a published source: <Names drugs={dropped} />. <Link className="link" href="/drugs/dropped">Reasons</Link></p>

      <h2>Which AI companies have the most drugs?</h2>
      <p>{ranked.map(({ c, n }, i) => <span key={c.id}>{i > 0 && ", "}<CompanyLink id={c.id}>{c.name}</CompanyLink> ({n})</span>)}. This counts dropped drugs too.</p>

      <h2>What counts as an AI drug?</h2>
      <p>Here, any drug from a company built around AI or large-scale computation. That is not the same as a drug AI designed, so each one says what AI did. <Link className="link" href="/methodology">Methodology</Link></p>
    </div>
  );
}
