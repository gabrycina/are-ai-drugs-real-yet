import { CompanyDetail } from "@/components/CompanyDetail";
import { Drawer } from "@/components/Drawer";
import { assets, companies, rows } from "@/lib/data";
import { trackerMetadata } from "@/lib/metadata";
import { companyShareText } from "@/lib/view";

export const dynamicParams = false;
export const generateStaticParams = () => companies.map(({ id }) => ({ id }));

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props) {
  const { id } = await params;
  return trackerMetadata(rows.find((r) => r.id === id));
}

export default async function CompanyPage({ params }: Props) {
  const { id } = await params;
  const company = companies.find((c) => c.id === id)!;
  return (
    <Drawer title={company.name}>
      <CompanyDetail company={company} assets={assets.filter((a) => a.company_id === id)} post={companyShareText(rows.find((r) => r.id === id)!)} />
    </Drawer>
  );
}
