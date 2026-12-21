import { Film } from "@/components/Film";
import { Share } from "@/components/Share";
import { Tracker } from "@/components/Tracker";
import { drugs, rows, sync } from "@/lib/data";
import { SITE } from "@/lib/site";
import { shareText } from "@/lib/view";

/** The table lives in the layout, so opening a company never re-renders it or loses your place. */
export default function TrackerLayout({ children, modal }: { children: React.ReactNode; modal: React.ReactNode }) {
  return (
    <>
      <Film />
      <Tracker rows={rows} drugs={drugs} year={Number(sync.last_synced_at.slice(0, 4))} share={<Share url={SITE.url} text={shareText(rows)} />} />
      {children}
      {modal}
    </>
  );
}
