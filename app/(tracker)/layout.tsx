import { Film } from "@/components/Film";
import { Tracker } from "@/components/Tracker";
import { companies, drugs, rows, sync } from "@/lib/data";

const reached = (shelf: number) => drugs.filter((d) => d.shelf >= shelf).length;

/** The table lives in the layout, so opening a company never re-renders it or loses your place. */
export default function TrackerLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Film drugs={drugs.length} companies={companies.length} phase2={reached(2)} approved={reached(4)} drifting={21} />
      <div><Tracker rows={rows} drugs={drugs} year={Number(sync.last_synced_at.slice(0, 4))} /></div>
      {children}
    </>
  );
}
