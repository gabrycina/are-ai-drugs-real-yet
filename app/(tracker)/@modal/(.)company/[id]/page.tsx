import { CompanyDetail } from "@/components/CompanyDetail";
import { Drawer } from "@/components/Drawer";
import { companies } from "@/lib/data";

export const dynamicParams = false;
export const generateStaticParams = () => companies.map(({ id }) => ({ id }));

/** A company opened from the table slides over it. The same address opened directly is a full page: app/company/[id]. */
export default async function CompanyOverTable({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const company = companies.find((c) => c.id === id)!;
  return <Drawer title={company.name}><CompanyDetail company={company} heading="h3" /></Drawer>;
}
