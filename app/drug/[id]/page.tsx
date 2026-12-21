import Link from "next/link";
import { Facts, Trials, Verdict } from "@/components/CompanyDetail";
import { CompanyLink } from "@/components/CompanyLink";
import { Crumbs } from "@/components/Crumbs";
import { DrugTable } from "@/components/DrugTable";
import { JsonLd } from "@/components/JsonLd";
import { Moves } from "@/components/Moves";
import { Share } from "@/components/Share";
import { assets, changelog, companies } from "@/lib/data";
import { areaGroups } from "@/lib/groups";
import { pageMetadata } from "@/lib/metadata";
import { SITE, disputeUrl } from "@/lib/site";
import { ROLE, byStage, drugIntro, otherNames, plural, shortName } from "@/lib/text";
import { DESIGNER, day } from "@/lib/view";

export const dynamicParams = false;
export const generateStaticParams = () => assets.map((a) => ({ id: a.asset_id }));

type Props = { params: Promise<{ id: string }> };
const load = async ({ params }: Props) => {
  const { id } = await params;
  const drug = assets.find((a) => a.asset_id === id)!;
  return { drug, company: companies.find((c) => c.id === drug.company_id)! };
};

export async function generateMetadata(props: Props) {
  const { drug: a, company: c } = await load(props);
  return pageMetadata({
    title: `${a.name}, ${c.name}: ${a.stage === "Discontinued" ? "dropped" : a.stage}`,
    description: `${drugIntro(a, c)} ${ROLE[a.ai_attribution]}${a.trials.length ? ` ${plural(a.trials.length, "registered trial")}, with sources.` : ""}`,
    path: `/drug/${a.asset_id}`, card: `drug=${a.asset_id}`,
  });
}

export default async function DrugPage(props: Props) {
  const { drug: a, company: c } = await load(props);
  const path = `/drug/${a.asset_id}`;
  const others = otherNames(a);
  const moves = changelog.filter((e) => e.asset_id === a.asset_id);
  const area = areaGroups.find((g) => g.drugs.includes(a));
  const related = area?.drugs.filter((d) => d !== a).sort(byStage).slice(0, 8) ?? [];
  return (
    <article className="max-w-3xl py-4 sm:py-8">
      <JsonLd data={{
        "@type": "Drug", name: shortName(a), url: `${SITE.url}${path}`, description: drugIntro(a, c),
        alternateName: [...new Set([...a.aliases, ...(a.approval ? [a.approval.brand_name] : [])])].filter((n) => n !== shortName(a)),
        manufacturer: { "@type": "Organization", name: c.name, url: c.website },
      }} />
      <Crumbs trail={[["Drugs", "/drugs"], [c.name, `/company/${c.id}`], [shortName(a), path]]} />
      <h1 className="mt-4 text-balance font-display text-2xl font-medium wrap-anywhere">{a.name}</h1>
      <p className="mb-8 mt-4 text-lg text-muted">{drugIntro(a, c)}</p>
      <Facts facts={[
        ["Stage", a.stage],
        ["Disease", a.indication],
        ["Company", <CompanyLink key="c" id={c.id}>{c.name}</CompanyLink>],
        ["Designed by", <span key="d" className="inline-block first-letter:uppercase">{DESIGNER[a.ai_attribution]}</span>],
        ["Type", a.modality],
        ...(a.partner ? [["Partner", a.partner] as [string, string]] : []),
        ...(others.length ? [["Also called", others.join(", ")] as [string, string]] : []),
      ]} />
      <Share className="mt-6" url={`${SITE.url}${path}`} text={`${a.name}\n\nStage: ${a.stage}\nDesigned by ${DESIGNER[a.ai_attribution]}${a.attribution_basis === "Curated" ? "" : " (unchecked)"}`} />

      <section className="mt-10 space-y-2">
        <h2 className="border-b border-ink pb-2 font-display text-lg font-medium">AI&rsquo;s role</h2>
        <p className="pt-2">{ROLE[a.ai_attribution]}</p>
        {a.attribution_source_url
          ? <p>{a.attribution_note} <a className="link" href={a.attribution_source_url}>Source</a></p>
          : <p className="text-muted">This is the company&rsquo;s usual approach. It has not been checked for this drug. <Link className="link" href="/methodology#attribution">How this is decided</Link></p>}
      </section>

      <section className="mt-10 space-y-4">
        <h2 className="border-b border-ink pb-2 font-display text-lg font-medium">{a.trials.length ? plural(a.trials.length, "trial") : "Trials"}</h2>
        <Verdict asset={a} />
        {a.trials.length > 0 && <Trials trials={a.trials} />}
        <p className="text-sm text-muted">{a.verification_level} {day(a.last_verified_at)}. <a className="link" href={disputeUrl(`${c.name}: ${a.name}`)}>Report a mistake</a></p>
      </section>

      {moves.length > 0 && (
        <section className="mt-10">
          <h2 className="border-b border-ink pb-2 font-display text-lg font-medium">Clinical moves</h2>
          <Moves events={moves} />
        </section>
      )}
      {area && related.length > 0 && (
        <section className="mt-10">
          <h2 className="font-display text-lg font-medium"><Link className="link" href={`/drugs/${area.slug}`}>{area.title}</Link></h2>
          <DrugTable drugs={related} />
        </section>
      )}
    </article>
  );
}
