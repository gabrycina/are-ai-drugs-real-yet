"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { SHELVES, headline, verdict, type Drug } from "@/lib/view";

const COLOR = ["var(--color-stage-0)", "var(--color-stage-1)", "var(--color-stage-1)", "var(--color-stage-2)", "var(--color-stage-3)"];
const LAST = SHELVES.length - 1;
const RAIN = 1700; // everything lands on the first shelf
const STEP = 720; // then one shelf opens at a time
const FALL = 460;
const SEEN = "opening-seen";

/** Steady pseudo-random number per drug and purpose, so the drop looks loose but always plays the same. */
const noise = (i: number, salt: number) => { const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453; return x - Math.floor(x); };

/**
 * Every tracked drug is one pill, laid out by CSS on the shelf it reached. The
 * drop only moves pills from where they start to where they already are, so the
 * scene is complete without JavaScript or motion and never shifts the page.
 */
export function Opening({ drugs, companies, hrefFor, children }: { drugs: Drug[]; companies: number; hrefFor: (companyId: string) => string; children: React.ReactNode }) {
  const router = useRouter();
  const scene = useRef<HTMLDivElement>(null);
  const running = useRef<{ stop: () => void }>(null);
  const [open, setOpen] = useState<number>(LAST); // the shelf the drop has got to
  const [hot, setHot] = useState<{ drug: Drug; x: number; y: number } | null>(null);

  const approved = drugs.filter((d) => d.shelf === LAST);

  const play = useCallback(() => {
    running.current?.stop();
    setHot(null);
    scene.current!.dataset.ready = "";
    running.current = drop(scene.current!, setOpen);
  }, []);

  useLayoutEffect(() => {
    const el = scene.current!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const plays = !still && location.pathname === "/" && !location.search && !sessionStorage.getItem(SEEN);
    el.dataset.ready = plays ? "waiting" : "";
    // The film comes first, so the drop waits until its shelves are on screen.
    const seen = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      seen.disconnect();
      sessionStorage.setItem(SEEN, "1");
      play();
    }, { threshold: 0.35 });
    if (plays) seen.observe(el);
    return () => { seen.disconnect(); running.current?.stop(); };
  }, [play]);

  const find = (e: React.PointerEvent | React.MouseEvent, reach: number) => {
    let best: HTMLElement | null = null;
    for (const el of scene.current!.querySelectorAll<HTMLElement>(".pill")) {
      const r = el.getBoundingClientRect();
      const d = Math.hypot(Math.max(r.left - e.clientX, 0, e.clientX - r.right), Math.max(r.top - e.clientY, 0, e.clientY - r.bottom));
      if (d < reach) [best, reach] = [el, d];
    }
    if (!best) return null;
    const r = best.getBoundingClientRect(), box = scene.current!.getBoundingClientRect();
    return { drug: drugs.find((d) => d.id === best.dataset.id)!, x: Math.min(Math.max(r.left + r.width / 2 - box.left, 128), box.width - 128), y: r.top - box.top };
  };

  return (
    <section className="grid pt-10 sm:pt-16 xl:grid-cols-[auto_1fr] xl:gap-x-10">
      <h2 className="font-serif text-2xl font-semibold"><span className="block">{headline(drugs.length, approved.length).join(" ")}</span> <span className="block">{verdict(approved)}</span></h2>
      <div className="order-1 mt-6 xl:order-none xl:mt-0 xl:mb-3 xl:max-w-sm xl:self-end xl:justify-self-end">
        {approved.map((d) => d.roleNote && d.roleSource && <p key={d.id}>{d.roleNote} <a className="link" href={d.roleSource}>Source</a></p>)}
        <p className="mt-2 text-muted">Each pill is one drug from {companies} AI-first companies, at the furthest stage it reached.</p>
        <a className="link tap" href="#companies">Go to the companies</a>
      </div>

      <div ref={scene} className="scene relative mt-4 cursor-default xl:col-span-2 xl:mt-6 select-none"
        onPointerMove={(e) => e.pointerType === "mouse" && setHot(find(e, 4))}
        onPointerLeave={(e) => e.pointerType === "mouse" && setHot(null)}
        onClick={(e) => {
          if ((e.target as HTMLElement).closest("a")) return;
          const hit = find(e, 20);
          // A mouse has already seen the label. A finger needs to read it before choosing to open.
          if (hit && (e.nativeEvent as PointerEvent).pointerType === "mouse") router.push(hrefFor(hit.drug.companyId), { scroll: false });
          else setHot(hit);
        }}>
        <ol>
          {SHELVES.map((name, i) => {
            const here = drugs.filter((d) => d.shelf === i);
            const active = here.filter((d) => d.stage !== "Discontinued");
            const stopped = here.length - active.length;
            // Mid-drop, the open shelf holds everything that has not fallen further yet.
            const count = i > open ? 0 : i < open ? active.length : drugs.filter((d) => d.shelf >= i).length;
            return (
              <li key={name} data-open={i === open || undefined} className="shelf flex items-end gap-4 border-b border-rule pt-3 pb-2 sm:gap-6">
                <p className="w-24 shrink-0 leading-none sm:w-48">
                  <span className={`num block text-xl leading-none ${i === LAST && count ? "text-stage-3" : ""}`}>{count}</span>
                  <span className={`mt-1 block text-sm ${i === LAST ? "text-ink" : "text-muted"}`}>{name}</span>
                  {stopped > 0 && <span className={`mt-1 block text-sm leading-none text-muted ${i < open ? "" : "invisible"}`}>{stopped} more dropped</span>}
                </p>
                <div aria-hidden className={`pile flex-1 ${i === LAST ? "pill-lg" : ""}`} data-shelf={i}>
                  {[...active, ...here.filter((d) => d.stage === "Discontinued")].map((d) => (
                    <span key={d.id} data-id={d.id} data-hot={hot?.drug.id === d.id || undefined} className="pill"
                      style={{ "--c": d.stage === "Discontinued" ? "var(--color-stage-x)" : COLOR[i] } as React.CSSProperties} />
                  ))}
                  {i === LAST && open === LAST && active.length === 1 && <span className="ml-2 text-sm">{active[0].name}<span className="block text-muted">{active[0].company}</span></span>}
                </div>
              </li>
            );
          })}
        </ol>
        {hot && (
          <Link href={hrefFor(hot.drug.companyId)} scroll={false} tabIndex={-1} className="pointer-events-none absolute z-10 block w-64 -translate-x-1/2 -translate-y-full rounded-sm bg-ink p-3 text-sm text-paper pointer-coarse:pointer-events-auto" style={{ left: hot.x, top: hot.y - 10 }}>
            <span className="block font-semibold">{hot.drug.name}</span>
            <span className="block">{hot.drug.company}</span>
            <span className="block">{hot.drug.stage === "Discontinued" ? `Dropped after reaching ${hot.drug.reached}` : hot.drug.stage}, {hot.drug.indication}</span>
            <span className="block">Designed by {hot.drug.designer}</span>
          </Link>
        )}
      </div>

      <div className="order-1 mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 xl:order-none xl:col-span-2 xl:mt-6">
        {children}
        <button className="btn link motion-reduce:hidden" onClick={play}>Replay the drop</button>
      </div>
    </section>
  );
}

/** Plays the drop over the finished layout. Only transforms are animated. */
function drop(scene: HTMLElement, onShelf: (shelf: number) => void) {
  const piles = [...scene.querySelectorAll<HTMLElement>(".pile")];
  const pills = piles.flatMap((pile, shelf) => [...pile.querySelectorAll<HTMLElement>(".pill")].map((el) => ({ el, shelf, end: el.getBoundingClientRect() })));
  const gap = parseFloat(getComputedStyle(piles[0]).columnGap);
  const size = pills[0].end;
  const boxes = piles.map((p) => p.getBoundingClientRect());

  /** Centre of the nth slot on a shelf, counted along the bottom row and then upwards, as CSS stacks them. */
  const slot = (shelf: number, n: number) => {
    const b = boxes[shelf];
    const perRow = Math.max(1, Math.floor((b.width + gap) / (size.width + gap)));
    return { x: b.left + (n % perRow) * (size.width + gap) + size.width / 2, y: b.bottom - Math.floor(n / perRow) * (size.height + gap) - size.height / 2 };
  };

  const total = RAIN + LAST * STEP + 500;
  // Pills are ordered by shelf, so whoever stays already holds the slot it keeps and whoever leaves is stacked behind.
  const firstOf = piles.map((_, s) => pills.findIndex((p) => p.shelf >= s));
  const animations = pills.map(({ el, shelf, end }, i) => {
    const home = { x: end.left + end.width / 2, y: end.top + end.height / 2 };
    const frames: Keyframe[] = [];
    // The approved pill is drawn larger, but falls at the same size as the rest and grows when it lands.
    const at = (t: number, p: { x: number; y: number }, turn: number, easing = "linear", scale = size.width / end.width) =>
      frames.push({ offset: Math.min(t / total, 1), transform: `translate(${p.x - home.x}px, ${p.y - home.y}px) rotate(${turn}deg) scale(${scale})`, easing });
    const place = (s: number) => (s === shelf ? home : slot(s, i - firstOf[s]));
    const land = (t: number, p: { x: number; y: number }, s: number) => {
      const tilt = (noise(i, s) - 0.5) * 24;
      at(t, p, tilt, "ease-out");
      at(t + 70, { x: p.x, y: p.y - 7 }, tilt / 2, "ease-in");
      at(t + 150, p, 0);
    };

    const start = noise(i, 9) * 900, first = place(0);
    // Kept inside the pile's width: a pill falling past the edge would widen the page on a phone.
    const x = first.x + (noise(i, 8) - 0.5) * 220;
    const above = { x: Math.min(Math.max(x, boxes[0].left), boxes[0].right - size.width / 2), y: -40 - noise(i, 7) * 160 };
    const spin = (noise(i, 6) - 0.5) * 540;
    at(0, above, spin);
    at(start, above, spin, "cubic-bezier(0.5, 0, 0.9, 0.6)");
    land(start + 600, first, 0);
    for (let s = 1; s <= shelf; s++) {
      const t = RAIN + (s - 1) * STEP + noise(i, s + 20) * 130;
      at(t, place(s - 1), 0, "cubic-bezier(0.5, 0, 0.9, 0.6)");
      land(t + FALL, place(s), s);
    }
    if (shelf === LAST) at(total - 120, home, 0, "ease-out", 1.12);
    at(total, home, 0, "linear", 1);
    return el.animate(frames, { duration: total, fill: "backwards" });
  });

  onShelf(0);
  const timers = Array.from({ length: LAST }, (_, s) => setTimeout(() => onShelf(s + 1), RAIN + s * STEP + FALL * 0.8));
  const stop = () => {
    timers.forEach(clearTimeout);
    animations.forEach((a) => a.cancel());
    removeEventListener("resize", stop);
    onShelf(LAST);
  };
  addEventListener("resize", stop, { once: true });
  return { stop };
}
