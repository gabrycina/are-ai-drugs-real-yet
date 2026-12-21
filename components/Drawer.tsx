"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLayoutEffect, useRef } from "react";
import { parseView, viewUrl } from "@/lib/url-state";

/** Server-rendered open, so a company page reads without JavaScript. Hydration then makes it a true modal. */
export function Drawer({ title, children }: { title: string; children: React.ReactNode }) {
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  // Closing before removal is what makes the browser hand focus back to the row that opened it.
  useLayoutEffect(() => {
    const dialog = ref.current!;
    dialog.open = false;
    dialog.showModal();
    heading.current!.focus(); // screen readers announce the company, and Tab goes to Close next
    return () => dialog.close();
  }, []);

  // Go back when this site is one step back, which keeps scroll and focus. Otherwise land on the table.
  const close = (e: React.SyntheticEvent) => {
    e.preventDefault();
    const { navigation } = window as { navigation?: { canGoBack: boolean } };
    if (navigation?.canGoBack) router.back();
    else router.replace(viewUrl(parseView(location.search)), { scroll: false });
  };

  return (
    <dialog open ref={ref} aria-labelledby="drawer-title" className="drawer bg-paper text-ink"
      onCancel={close} onClick={(e) => { if (e.target === e.currentTarget) close(e); }}>
      <div className="min-h-full px-4 pb-16 sm:px-8">
        <div className="sticky top-0 flex items-center justify-between gap-4 bg-paper py-4">
          <h2 id="drawer-title" ref={heading} tabIndex={-1} className="text-balance outline-none font-serif text-xl font-semibold">{title}</h2>
          <Link href="/" className="btn -mr-3 shrink-0 px-3" onClick={close}>Close</Link>
        </div>
        {children}
      </div>
    </dialog>
  );
}
