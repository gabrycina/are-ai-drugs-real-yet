"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLayoutEffect, useRef, useState } from "react";
import { track } from "@/lib/track";
import { VIEW_LINK } from "@/lib/url-state";
import { SHELVES, type Drug } from "@/lib/view";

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
export function Opening({ drugs, hrefFor, children, share, figures }: { drugs: Drug[]; hrefFor: (companyId: string) => string; children: React.ReactNode; share: React.ReactNode; figures: React.ReactNode }) {
  const router = useRouter();
  const scene = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<number>(LAST); // the shelf the drop has got to
  const [hot, setHot] = useState<{ drug: Drug; x: number; y: number } | null>(null);

  const count = (test: (d: Drug) => boolean) => drugs.filter(test).length;

  useLayoutEffect(() => {
    const el = scene.current!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const plays = !still && location.pathname === "/" && !VIEW_LINK.test(location.search) && !sessionStorage.getItem(SEEN);
    el.dataset.ready = plays ? "waiting" : "";
    let stop = () => {};
    // The film comes first, so the drop waits until its shelves are on screen.
    const seen = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return void (plays && setOpen(0)); // the counts wait at the start, not on the answer
      seen.disconnect();
      track("reached_data");
      if (!plays) return;
      sessionStorage.setItem(SEEN, "1");
      el.dataset.ready = "";
      stop = drop(el, setOpen);
    }, { threshold: 0.35 });
    if (location.pathname === "/") seen.observe(el);
    return () => { seen.disconnect(); stop(); };
  }, []);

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
    <section className="depths" aria-label="Every drug, by the furthest stage it reached">
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
        <h2 className="font-display text-2xl font-medium">{drugs.length} drugs</h2>
        <ul className="flex flex-wrap items-center gap-x-6 gap-y-1">
          <Key kind="ai" label="Designed by AI" n={count((d) => d.aiDesigned)} />
          <Key kind="people" label="Not designed by AI" n={count((d) => !d.aiDesigned)} />
          <Key kind="dropped" label="Dropped" n={count((d) => d.stage === "Discontinued")} />
          <li><Link className="film-link tap" href="/methodology#attribution">{count((d) => !d.roleSource)} not checked yet</Link></li>
        </ul>
      </div>

      <div ref={scene} className="scene relative mt-6 cursor-default select-none sm:mt-10"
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
            const active = here.filter((d) => d.stage !== "Discontinued").sort((a, b) => +b.aiDesigned - +a.aiDesigned);
            // Mid-drop, the open shelf holds everything that has not fallen further yet.
            const n = i > open ? 0 : i < open ? active.length : drugs.filter((d) => d.shelf >= i).length;
            return (
              <li key={name} data-open={i === open || undefined} className="shelf flex items-end gap-4 sm:gap-6">
                <p className="w-24 shrink-0 sm:w-48">
                  <span className={`num block text-2xl ${i === LAST && n ? "text-approved" : ""}`}>{n}</span>
                  <span className="block text-sm">{name}</span>
                </p>
                <div aria-hidden className={`pile flex-1 ${i === LAST ? "pill-lg" : ""}`} data-shelf={i}>
                  {[...active, ...here.filter((d) => d.stage === "Discontinued")].map((d) => (
                    <span key={d.id} data-id={d.id} data-hot={hot?.drug.id === d.id || undefined} className={`pill pill-${d.aiDesigned ? "ai" : "people"} ${i === LAST ? "pill-approved" : ""} ${d.stage === "Discontinued" ? "pill-dropped" : ""}`} />
                  ))}
                  {i === LAST && open === LAST && active.length === 1 && <span className="ml-3 leading-tight">{active[0].name.replace(/ \(.*/, "")}<span className="block text-sm opacity-70">Designed by {active[0].designer}</span></span>}
                </div>
              </li>
            );
          })}
        </ol>
        {hot && (
          <Link href={hrefFor(hot.drug.companyId)} scroll={false} tabIndex={-1} className="pointer-events-none absolute z-10 block w-64 -translate-x-1/2 -translate-y-full rounded-sm bg-paper p-3 text-sm text-ink pointer-coarse:pointer-events-auto" style={{ left: hot.x, top: hot.y - 10 }}>
            <span className="block font-semibold">{hot.drug.name}</span>
            <span className="block">{hot.drug.company}</span>
            <span className="block">{hot.drug.stage === "Discontinued" ? `Dropped after reaching ${hot.drug.reached}` : hot.drug.stage}, {hot.drug.indication}</span>
            <span className="block">Designed by {hot.drug.designer}{!hot.drug.roleSource && " (unchecked)"}</span>
          </Link>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-4 sm:mt-6">
        {children}
        {/* Arrives with the last pill, when the question has just been answered. */}
        <div className="landing max-sm:w-full" data-waiting={open < LAST || undefined}>{share}</div>
      </div>
      {figures}
    </section>
  );
}

function Key({ kind, label, n }: { kind: string; label: string; n: number }) {
  return <li className="flex items-center gap-2"><span aria-hidden className={`pill pill-key pill-${kind}`} />{label} <span className="num opacity-70">{n}</span></li>;
}

/** Plays the drop over the finished layout. Only transforms are animated. */
function drop(scene: HTMLElement, onShelf: (shelf: number) => void): () => void {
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
  return stop;
}
