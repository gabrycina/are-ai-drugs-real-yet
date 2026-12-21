"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export type FilmFacts = { drugs: number; companies: number; phase2: number; approved: number; drifting: number };

/**
 * The opening film. It is pinned to the screen while the claims scroll over it,
 * and the scroll position decides which moment of it is showing. The numbers are
 * page text, never part of the picture, so the daily sync keeps them true.
 * Without JavaScript or motion the first frame stays as a still.
 */
export function Film({ drugs, companies, phase2, approved, drifting }: FilmFacts) {
  // Decided once: opening a company from the table must not remove the film above it and move the page.
  const path = usePathname();
  const [shown] = useState(path === "/");
  const film = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const el = film.current, v = video.current;
    const saver = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    if (!el || !v || !el.offsetHeight || saver || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const stop = new AbortController();
    let url = "", frame = 0, now = 0;

    const tick = () => {
      const box = el.getBoundingClientRect();
      const goal = Math.min(Math.max(-box.top / (box.height - innerHeight), 0), 1);
      now += (goal - now) * 0.18; // glides to where the reader is, so a mouse wheel does not jerk it
      if (Math.abs(goal - now) < 0.0005) now = goal;
      const time = now * (v.duration - 0.05);
      if (!v.seeking && Math.abs(v.currentTime - time) > 0.01) v.currentTime = time;
      frame = now === goal && !v.seeking ? 0 : requestAnimationFrame(tick);
    };
    const wake = () => { if (url && !frame) frame = requestAnimationFrame(tick); };

    // Loaded whole: seeking inside a half-loaded film stutters.
    fetch(`/film/${matchMedia("(orientation: portrait)").matches ? "tall" : "wide"}.mp4`, { signal: stop.signal })
      .then((r) => (r.ok ? r.blob() : Promise.reject(r.status)))
      .then(async (blob) => {
        const loaded = new Promise((done) => v.addEventListener("loadeddata", done, { once: true, signal: stop.signal }));
        v.preload = "auto"; // Safari decodes nothing without this
        v.src = url = URL.createObjectURL(blob);
        await v.play().then(() => v.pause(), () => {}); // iPhones only draw a video that has started once
        await loaded;
        v.dataset.ready = "";
        wake();
      })
      .catch(() => {}); // the still remains
    addEventListener("scroll", wake, { passive: true, signal: stop.signal });
    addEventListener("resize", wake, { signal: stop.signal });
    return () => { stop.abort(); cancelAnimationFrame(frame); if (url) URL.revokeObjectURL(url); };
  }, []);

  if (!shown) return null;
  return (
    <section ref={film} className="film" aria-label="Introduction">
      <div className="film-stage" aria-hidden>
        <picture>
          <source media="(orientation: portrait)" srcSet="/film/tall.avif" />
          <img src="/film/wide.avif" alt="" fetchPriority="high" />
        </picture>
        <video ref={video} muted playsInline preload="none" tabIndex={-1} />
      </div>
      <div className="film-claims">
        <Claim>
          <h1 className="film-title">Are AI drugs real yet?</h1>
          <p>A public record of how far AI-first drug companies have really got. Scroll to follow one drug.</p>
          <p><a className="film-link tap" href="#companies">Skip to the data</a></p>
        </Claim>
        <Claim>
          <h2 className="film-title"><span className="block">{drugs} drugs.</span> <span className="block">{companies} companies.</span></h2>
          <p>The molecules drifting past are {drifting} of them, drawn from their published structures.</p>
        </Claim>
        <Claim>
          <h2 className="film-title">{phase2} have reached Phase 2.</h2>
          <p>The other {drugs - phase2} are in the lab or in early trials, or were dropped there.</p>
        </Claim>
        <Claim>
          <h2 className="film-title">{approved === 1 ? "One is" : `${approved} are`} approved.</h2>
          <p>This is lirafugratinib, for a rare bile duct cancer, locked into the protein it blocks. How much AI shaped it is <Link className="film-link" href="/methodology#film">still being checked</Link>.</p>
          <p className="flex flex-wrap gap-x-6">
            <Link className="film-link tap" href="/company/relay" scroll={false}>Its record</Link>
            <a className="film-link tap" href="https://www.rcsb.org/structure/8STG">Crystal structure 8STG</a>
          </p>
        </Claim>
      </div>
    </section>
  );
}

function Claim({ children }: { children: React.ReactNode }) {
  return <div className="claim"><div className="claim-hold"><div className="claim-text">{children}</div></div></div>;
}
