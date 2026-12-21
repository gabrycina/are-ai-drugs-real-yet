"use client";

import { useRouter } from "next/navigation";
import { useLayoutEffect, useRef } from "react";
import { parseView, viewUrl } from "@/lib/url-state";
import { trackerHistory } from "./Tracker";

export function Drawer({ title, children }: { title: string; children: React.ReactNode }) {
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);

  // Closing before removal is what makes the browser hand focus back to the row that opened it.
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  const close = () =>
    trackerHistory.openedHere ? router.back() : router.replace(viewUrl(parseView(location.search)), { scroll: false });

  return (
    <dialog ref={ref} aria-labelledby="drawer-title" className="drawer bg-paper text-ink"
      onCancel={(e) => { e.preventDefault(); close(); }}
      onClick={(e) => { if (e.target === e.currentTarget) close(); }}>
      <div className="min-h-full px-4 pb-16 sm:px-8">
        <div className="sticky top-0 flex items-center justify-between gap-4 bg-paper py-4">
          <h2 id="drawer-title" className="text-balance font-serif text-xl font-semibold">{title}</h2>
          <button className="btn -mr-3 shrink-0 px-3" onClick={close}>Close</button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
