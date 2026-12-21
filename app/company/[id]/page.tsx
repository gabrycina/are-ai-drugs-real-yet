import { CompanyDetail } from "@/components/CompanyDetail";
import { Crumbs } from "@/components/Crumbs";
import { JsonLd } from "@/components/JsonLd";
import { Moves } from "@/components/Moves";
import { assets, changelog, companies } from "@/lib/data";
import { pageMetadata } from "@/lib/metadata";
import { SITE } from "@/lib/site";
import { companyIntro } from "@/lib/text";

export const dynamicParams = false;
export const generateStaticParams = () => companies.map(({ id }) => ({ id }));

type Props = { params: Promise<{ id: string }> };
const load = async ({ params }: Props) => {
  const { id } = await params;
  const company = companies.find((c) => c.id === id)!;
  return { company, own: assets.filter((a) => a.company_id === id) };
};

export async function generateMetadata(props: Props) {
  const { company: c, own } = await load(props);
  return pageMetadata({
    title: own.length ? `${c.name}: drug pipeline and clinical trials` : `${c.name}: AI drug discovery company`,
    description: companyIntro(c, own), path: `/company/${c.id}`, card: `company=${c.id}`,
  });
}

export default async function CompanyPage(props: Props) {
  const { company: c, own } = await load(props);
  const moves = changelog.filter((e) => e.company_id === c.id);
  return (
    <article className="max-w-3xl py-4 sm:py-8">
      <JsonLd data={{ "@type": "Organization", name: c.name, url: c.website, foundingDate: String(c.founded_year), logo: `${SITE.url}/logos/${c.id}.webp`, mainEntityOfPage: `${SITE.url}/company/${c.id}` }} />
      <Crumbs trail={[["Companies", "/"], [c.name, `/company/${c.id}`]]} />
      <h1 className="mt-4 text-balance font-display text-2xl font-medium wrap-anywhere">{c.name}</h1>
      <p className="mb-8 mt-4 text-lg text-muted">{companyIntro(c, own)}</p>
      <CompanyDetail company={c} heading="h2" />
      {moves.length > 0 && (
        <section className="mt-10">
          <h2 className="border-b border-ink pb-2 font-display text-lg font-medium">Clinical moves</h2>
          <Moves events={moves} />
        </section>
      )}
    </article>
  );
}
