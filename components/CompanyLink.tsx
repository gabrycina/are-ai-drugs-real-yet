/**
 * Opens a company's own page. A plain link on purpose: the router would treat it like a click in the
 * homepage table and open the homepage with the company in a panel.
 */
export function CompanyLink({ id, className = "link", children }: { id: string; className?: string; children: React.ReactNode }) {
  return <a className={className} href={`/company/${id}`}>{children}</a>;
}
