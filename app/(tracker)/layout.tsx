import { Film } from "@/components/Film";
import { Tracker } from "@/components/Tracker";
import { drugs, rows, sync } from "@/lib/data";

/** The table lives in the layout, so opening a company never re-renders it or loses your place. */
export default function TrackerLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Film />
      <div><Tracker rows={rows} drugs={drugs} year={Number(sync.last_synced_at.slice(0, 4))} /></div>
      {children}
    </>
  );
}
