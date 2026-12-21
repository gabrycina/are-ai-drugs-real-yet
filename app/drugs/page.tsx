import { DrugList } from "@/components/DrugList";
import { assets, companies } from "@/lib/data";
import { inTrials, stageGroups } from "@/lib/groups";
import { pageMetadata } from "@/lib/metadata";

const n = (slug: string) => stageGroups.find((g) => g.slug === slug)!.drugs.length;
const intro = `${assets.length} drugs from ${companies.length} AI-first companies: ${n("approved")} approved, ${inTrials.length} in human trials (${n("phase-3")} of them in Phase 3) and ${n("dropped")} dropped.`;

export const metadata = pageMetadata({ title: "AI drugs in clinical trials: the full list", description: `${intro} Each one links to its trials and says what AI did.`, path: "/drugs" });

export default function Drugs() {
  return <DrugList title="AI drugs" intro={intro} drugs={assets} />;
}
