import type { Metadata } from "next";
import { Explorer } from "@/components/Explorer";
import { assets, companies, sync } from "@/lib/data";
import { SITE } from "@/lib/site";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { company } = await searchParams;
  const c = companies.find((x) => x.id === company);
  const n = c ? assets.filter((a) => a.company_id === c.id).length : 0;
  const title = c ? `${c.name}: ${c.highest_stage}` : SITE.name;
  const description = c
    ? `${n} tracked drug ${n === 1 ? "asset" : "assets"}, highest live stage ${c.highest_stage}. Every claim links to its source.`
    : SITE.description;
  const path = c ? `/?company=${c.id}` : "/";
  // The version in the URL changes on every sync, so X and Slack refetch the card.
  const v = sync.last_synced_at.slice(0, 10);
  const image = { url: `/api/og?v=${v}${c ? `&company=${c.id}` : ""}`, width: 1200, height: 630, alt: title };
  return {
    title: c ? title : { absolute: title },
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, siteName: SITE.name, type: "website", images: [image] },
    twitter: { card: "summary_large_image", title, description, creator: SITE.handle, images: [image] },
  };
}

export default async function Page({ searchParams }: Props) {
  const { company } = await searchParams;
  return (
    <Explorer
      companies={companies}
      assets={assets}
      year={Number(sync.last_synced_at.slice(0, 4))}
      initialCompany={companies.find((c) => c.id === company)?.id ?? null}
    />
  );
}
