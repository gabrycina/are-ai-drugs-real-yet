import Link from "next/link";
import { CompanyLink } from "./CompanyLink";
import { JsonLd, breadcrumbs } from "./JsonLd";

/** The way back up, for readers and for search results. The last step is the page itself. */
export function Crumbs({ trail }: { trail: [name: string, path: string][] }) {
  return (
    <nav aria-label="Breadcrumb">
      <JsonLd data={breadcrumbs(trail)} />
      <ol className="flex flex-wrap gap-x-2 text-sm text-muted">
        {trail.slice(0, -1).map(([name, path]) => (
          <li key={path} className="flex items-center gap-2">{path.startsWith("/company/") ? <CompanyLink className="link tap" id={path.slice(9)}>{name}</CompanyLink> : <Link className="link tap" href={path}>{name}</Link>}<span aria-hidden>/</span></li>
        ))}
        <li className="flex items-center" aria-current="page">{trail.at(-1)![0]}</li>
      </ol>
    </nav>
  );
}
