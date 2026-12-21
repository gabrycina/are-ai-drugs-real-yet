import Link from "next/link";
import { companies } from "@/lib/data";
import type { Asset } from "@/lib/schema";
import { byStage } from "@/lib/text";
import { DESIGNER } from "@/lib/view";
import { CompanyLink } from "./CompanyLink";
import { StageMark } from "./StageMark";

const names = new Map(companies.map((c) => [c.id, c.name]));

export function DrugTable({ drugs }: { drugs: Asset[] }) {
  return (
    <table className="w-full text-left">
      <thead className="border-b border-ink text-sm text-muted">
        <tr>
          <th scope="col" className="py-3 pr-4 font-normal">Drug</th>
          <th scope="col" className="w-28 py-3 pr-4 font-normal sm:w-56">Stage</th>
          <th scope="col" className="hidden py-3 pr-6 font-normal md:table-cell">Company</th>
          <th scope="col" className="hidden py-3 font-normal lg:table-cell">Designed by</th>
        </tr>
      </thead>
      <tbody>
        {[...drugs].sort(byStage).map((a) => (
          <tr key={a.asset_id} className="border-b border-rule align-top">
            <th scope="row" className="py-3 pr-4 font-normal max-sm:wrap-anywhere">
              <Link prefetch={false} className="link font-semibold" href={`/drug/${a.asset_id}`}>{a.name}</Link>
              <span className="block text-sm text-muted">{a.indication}</span>
              <span className="block text-sm text-muted md:hidden">{names.get(a.company_id)}</span>
            </th>
            <td className="py-3 pr-4"><StageMark stage={a.stage} /></td>
            <td className="hidden py-3 pr-6 md:table-cell"><CompanyLink id={a.company_id}>{names.get(a.company_id)}</CompanyLink></td>
            <td className="hidden py-3 lg:table-cell"><span className="block first-letter:uppercase">{DESIGNER[a.ai_attribution]}</span><span className="block text-sm text-muted">{a.attribution_basis === "Curated" ? "Checked" : "Unchecked"}</span></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
