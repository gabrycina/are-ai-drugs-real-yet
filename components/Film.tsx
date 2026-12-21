"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { RESTS, clamp, glide, pace, painter } from "@/lib/film";

/** The argument for this site, one line per scene. The answer belongs to the data below, not here. */
const TITLES = ["Are AI drugs real yet?", "AI can design a molecule", "Only trials show if it works", "So we follow the trials"];
/** When each title fades in and out, as a share of the film. Each window surrounds that title's rest. */
const TIMES = [[-1, -0.9, 0.12, 0.2], [0.23, 0.31, 0.43, 0.51], [0.55, 0.62, 0.71, 0.78], [0.84, 0.91, 2, 3]];

const ramp = (x: number, a: number, b: number) => clamp((x - a) / (b - a));

/**
 * The opening film. It is pinned to the screen and the scroll position decides
 * which moment is showing. Each video frame carries the picture on top and, under
 * it, a mask of whatever floats nearer than the titles. The mask cuts those shapes
 * out of the lettering, so molecules pass in front of it (see .film-type). Near
 * molecules keep bobbing while the page is still, and more so just after a scroll.
 * Without motion or JavaScript the first frame stays, with the four lines over it.
 */
export function Film() {
  // Decided once: opening a company from the table must not remove the film above it and move the page.
  const path = usePathname();
  const [shown] = useState(path === "/");
  const film = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const picture = useRef<HTMLCanvasElement>(null);
  const mask = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = film.current, v = video.current;
    if (!el || !v || !el.offsetHeight || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const stage = el.querySelector<HTMLElement>(".film-stage")!;
    const titles = [...el.querySelectorAll<HTMLElement>(".film-title")];
    const stop = new AbortController();
    const painters = [painter(picture.current!, false), painter(mask.current!, true)];
    let url = "", frame = 0, last = 0, stir = 0, fresh = false;
    let camera = { at: 0, speed: 0 };

    const tick = (ms: number) => {
      frame = requestAnimationFrame(tick);
      const seconds = (ms - last) / 1000;
      last = ms;
      const box = el.getBoundingClientRect();
      camera = glide(camera, clamp(-box.top / (box.height - stage.offsetHeight)), seconds);
      stir = Math.max(stir * Math.exp(-seconds * 0.9), Math.min(Math.abs(camera.speed) * 5, 1.6));
      const now = pace(camera.at);

      titles.forEach((title, i) => {
        const [a, b, c, d] = TIMES[i];
        title.style.opacity = String(ramp(now, a, b) * (1 - ramp(now, c, d)));
        title.style.transform = `scale(${1 + (now - RESTS[i]) * 0.6})`; // the camera moves towards it
      });

      const time = now * (v.duration - 0.05);
      if (v.readyState && !v.seeking && Math.abs(v.currentTime - time) > 0.01) v.currentTime = time;
      if (!v.videoWidth || !(fresh || "playing" in el.dataset)) return;
      for (const p of painters) {
        if (fresh) p?.load(v);
        p?.paint(ms / 1000, stir);
      }
      fresh = false;
      if (painters.every(Boolean)) el.dataset.playing = "";
    };
    // Costs nothing once the film has scrolled away.
    const watch = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(frame);
      if (e.isIntersecting) frame = requestAnimationFrame((ms) => { last = ms; tick(ms); });
    });
    watch.observe(el);
    v.addEventListener("seeked", () => { fresh = true; }, { signal: stop.signal });

    const saver = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
    // Loaded whole: seeking inside a half-loaded film stutters.
    if (!saver) fetch(`/film/${matchMedia("(orientation: portrait)").matches ? "tall" : "wide"}.mp4`, { signal: stop.signal })
      .then((r) => (r.ok ? r.blob() : Promise.reject(r.status)))
      .then(async (blob) => {
        const loaded = new Promise((done) => v.addEventListener("loadeddata", done, { once: true, signal: stop.signal }));
        v.preload = "auto"; // Safari decodes nothing without this
        v.src = url = URL.createObjectURL(blob);
        await v.play().then(() => v.pause(), () => {}); // iPhones only draw a video that has started once
        await loaded;
        v.currentTime = 0.001; // always seeks, so the first picture is drawn
      })
      .catch(() => {}); // the still remains
    return () => { stop.abort(); watch.disconnect(); cancelAnimationFrame(frame); if (url) URL.revokeObjectURL(url); };
  }, []);

  if (!shown) return null;
  return (
    <section ref={film} className="film" aria-label="Introduction">
      <div className="film-stage">
        <video ref={video} muted playsInline preload="none" tabIndex={-1} aria-hidden />
        <picture>
          <source media="(orientation: portrait)" srcSet="/film/tall.avif" />
          <img src="/film/wide.avif" alt="" fetchPriority="high" />
        </picture>
        <canvas ref={picture} aria-hidden />
        <div className="film-type">
          <div className="film-titles">
            {TITLES.map((title, i) => i === 0 ? <h1 key={title} className="film-title">{title}</h1> : <p key={title} className="film-title">{title}</p>)}
          </div>
          <canvas ref={mask} aria-hidden />
        </div>
      </div>
    </section>
  );
}
