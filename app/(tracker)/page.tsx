import { JsonLd } from "@/components/JsonLd";
import { assets, companies, sync } from "@/lib/data";
import { pageMetadata } from "@/lib/metadata";
import { SITE } from "@/lib/site";

const description = `${assets.length} drugs from ${companies.length} AI drug discovery companies, followed from the lab to FDA approval. Checked twice a day against ClinicalTrials.gov and openFDA.`;

export const metadata = pageMetadata({ title: "Are AI Drugs Real Yet? AI Drug Discovery Tracker", description, path: "/", absolute: true });

const file = (path: string, encodingFormat: string) => ({ "@type": "DataDownload", encodingFormat, contentUrl: `${SITE.url}${path}` });

/** The page itself is the layout's table. This adds what search engines need to list the site and its dataset. */
export default function Home() {
  const creator = { "@type": "Person", name: SITE.handle, url: SITE.x };
  return (
    <JsonLd data={{ "@graph": [
      { "@type": "WebSite", "@id": `${SITE.url}/#site`, name: SITE.name, url: SITE.url, description },
      {
        "@type": "Dataset", name: "AI drug discovery companies and their clinical pipelines", url: SITE.url,
        description: `${description} Each drug has its disease, clinical stage, registered trials, and how AI was used to find or design it. Each company has its status, founding year and, where a source exists, its funding.`,
        license: SITE.licenseUrl, creator, isAccessibleForFree: true, dateModified: sync.last_synced_at, sameAs: SITE.repo,
        keywords: ["AI drug discovery", "AI-designed drugs", "clinical trials", "drug pipeline", "FDA approval", "generative AI", "biotech"],
        distribution: [file("/export/companies.csv", "text/csv"), file("/export/assets.csv", "text/csv"), file("/export/dataset.json", "application/json")],
      },
    ] }} />
  );
}
