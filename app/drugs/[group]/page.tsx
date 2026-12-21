import { DrugList } from "@/components/DrugList";
import { groups, type Group } from "@/lib/groups";
import { pageMetadata } from "@/lib/metadata";
import { byStage, plural, shortName } from "@/lib/text";

export const dynamicParams = false;
export const generateStaticParams = () => groups.map((g) => ({ group: g.slug }));

type Props = { params: Promise<{ group: string }> };
const load = async ({ params }: Props) => {
  const { group } = await params;
  return groups.find((g) => g.slug === group)!;
};

function intro({ slug, drugs }: Group): string {
  if (!drugs.length) return "None yet among the companies tracked here.";
  const count = plural(drugs.length, "tracked drug");
  const lead = [...drugs].sort(byStage)[0];
  const byAi = drugs.filter((a) => a.ai_attribution === "De Novo / Generative AI").length;
  const ok = drugs.filter((a) => a.stage === "Approved").length;
  if (slug === "designed-by-ai") return `${count} whose molecule is credited to a generative AI model. The most advanced is ${shortName(lead)}, ${lead.stage}. ${ok ? `${ok} approved` : "None is approved"}.`;
  const who = byAi === 0 ? "None was designed by generative AI." : `Generative AI is credited with designing ${byAi}.`;
  if (["approved", "phase-3", "phase-2", "phase-1", "dropped"].includes(slug)) return `${count}. ${who}`;
  return `${count}. The most advanced is ${shortName(lead)}, ${lead.stage}. ${who}`;
}

export async function generateMetadata(props: Props) {
  const g = await load(props);
  const names = [...g.drugs].sort(byStage).slice(0, 3).map(shortName).join(", ");
  return pageMetadata({ title: g.title, description: `${intro(g)}${names ? ` Including ${names}.` : ""} Every trial is linked to ClinicalTrials.gov.`, path: `/drugs/${g.slug}` });
}

export default async function DrugGroup(props: Props) {
  const g = await load(props);
  return <DrugList title={g.title} intro={intro(g)} drugs={g.drugs} current={g.slug} />;
}
