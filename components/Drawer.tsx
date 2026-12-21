"use client";

import { useRouter } from "next/navigation";
import { useLayoutEffect, useRef } from "react";

/** Slides over the table. Only ever reached from it, so closing is one step back, which keeps scroll and focus. */
export function Drawer({ title, children }: { title: string; children: React.ReactNode }) {
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  // Closing before removal is what makes the browser hand focus back to the row that opened it.
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    heading.current!.focus(); // screen readers announce the company, and Tab goes to Close next
    return () => dialog.close();
  }, []);

  const close = (e: React.SyntheticEvent) => {
    e.preventDefault();
    router.back();
  };

  return (
    <dialog ref={ref} aria-labelledby="drawer-title" className="drawer bg-paper text-ink"
      onCancel={close} onClick={(e) => { if (e.target === e.currentTarget) close(e); }}>
      <div className="min-h-full px-4 pb-16 sm:px-8">
        <div className="sticky top-0 flex items-center justify-between gap-4 bg-paper py-4">
          <h2 id="drawer-title" ref={heading} tabIndex={-1} className="text-balance outline-none font-display text-xl font-medium">{title}</h2>
          <button className="btn -mr-3 shrink-0 px-3" onClick={close}>Close</button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
