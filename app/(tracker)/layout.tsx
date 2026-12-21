import { Tracker } from "@/components/Tracker";
import { drugs, rows, sync } from "@/lib/data";

/** The table lives in the layout, so opening a company never re-renders it or loses your place. */
export default function TrackerLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Tracker rows={rows} drugs={drugs} year={Number(sync.last_synced_at.slice(0, 4))} />
      {children}
    </>
  );
}
