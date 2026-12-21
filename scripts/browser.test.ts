/**
 * The behaviour a visitor relies on, in a real browser. Build first, then:
 *   npm run test:browser                      # serves the build itself
 *   BASE=https://... npm run test:browser     # or checks a deployed site
 */
import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { after, before, describe, test } from "node:test";
import { chromium, type Browser, type BrowserContextOptions, type Page } from "playwright-core";
import { assets, companies, drugs } from "../lib/data";
import { pages } from "../lib/pages";
import { pace } from "../lib/film";
import { SHELVES } from "../lib/view";

const PORT = 4391;
const BASE = process.env.BASE ?? `http://localhost:${PORT}`;
let server: ChildProcess | undefined;
let browser: Browser;

before(async () => {
  if (!process.env.BASE) {
    server = spawn("node_modules/.bin/next", ["start", "-p", String(PORT)], { stdio: "ignore" });
    for (let i = 0; !(await fetch(BASE).catch(() => null))?.ok; i++) {
      if (i > 100) throw new Error("server did not start; run npm run build first");
      await new Promise((r) => setTimeout(r, 100));
    }
  }
  browser = await chromium.launch({ channel: "chrome" });
});
after(async () => {
  await browser?.close();
  server?.kill();
});

/** Opens a page, runs the steps, and fails on any console error. */
async function visit(path: string, steps: (p: Page) => Promise<void>, options: BrowserContextOptions = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, ...options });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  if (process.env.BASE) page.setDefaultNavigationTimeout(30000); // the film really downloads
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(BASE + path, { waitUntil: "networkidle" });
  await steps(page);
  assert.deepEqual(errors, []);
  await context.close();
}
const url = (p: Page) => new URL(p.url());
const rowsIn = (p: Page) => p.locator("tbody tr").count();
const opened = (p: Page) => p.waitForSelector("dialog:modal");
const closed = (p: Page) => p.waitForSelector("dialog", { state: "detached" });
const focused = (p: Page) => p.evaluate(() => document.activeElement?.textContent ?? "");
const total = companies.length;

describe("site", { concurrency: 3 }, () => {
  test("the film follows the scroll, one title at a time", () =>
    visit("/", async (p) => {
      await p.waitForSelector(".film[data-playing]", { state: "attached" });
      // One title at a time, and the film never gives away the answer.
      const showing = () => p.locator(".film-title").evaluateAll((all) => all.filter((e) => +getComputedStyle(e).opacity > 0.5).map((e) => e.textContent));
      assert.doesNotMatch((await p.locator(".film-title").allTextContents()).join(" "), /\d|approved/);
      for (const share of [1 / 3, 2 / 3, 1, 0]) {
        await p.evaluate((share) => {
          const film = document.querySelector<HTMLElement>(".film")!;
          scrollTo(0, film.getBoundingClientRect().top + scrollY + share * (film.offsetHeight - innerHeight));
        }, share);
        // Waits for the camera to arrive: machines without a graphics card draw few frames a second.
        await p.waitForFunction((goal) => {
          const video = document.querySelector<HTMLVideoElement>(".film video")!;
          return Math.abs(video.currentTime / video.duration - goal) < 0.01;
        }, pace(share));
        assert.equal((await showing()).length, 1, `one title at ${share}`);
      }
      // Nothing scrolls, yet the molecules keep moving.
      const look = async () => (await p.locator(".film-stage").screenshot()).toString("base64");
      const before = await look();
      await p.waitForTimeout(700);
      assert.notEqual(await look(), before);
    }));

  test("shared views and direct company links skip the film", async () => {
    await visit("/?stage=Approved", async (p) => {
      assert.equal(await p.locator(".film").isVisible(), false);
      assert.ok(await p.getByRole("link", { name: "Are AI Drugs Real Yet?" }).isVisible());
    });
    await visit("/company/relay", async (p) => assert.equal(await p.locator(".film").count(), 0));
    await visit("/?utm_source=post&fbclid=1", async (p) => {
      assert.equal(await p.locator(".film").isVisible(), true, "a campaign tag is not a shared view");
      assert.equal(await p.locator(".shelf:last-child .num").textContent(), "0", "and the drop still waits");
    });
  });

  test("opening a company from the table keeps your place on the page", () =>
    visit("/", async (p) => {
      await p.locator("tbody tr").nth(10).scrollIntoViewIfNeeded();
      const y = () => p.evaluate(() => scrollY);
      const before = await y();
      await p.locator("tbody tr").nth(10).locator("th a").click();
      await opened(p);
      assert.equal(await y(), before);
      await p.keyboard.press("Escape");
      await closed(p);
      assert.equal(await y(), before);
    }));

  test("the opening drop ends on the true counts, plays once, and its pills open companies", () =>
    visit("/", async (p) => {
      const scene = () => p.locator(".scene").evaluate((e) => e.scrollIntoView({ block: "center" }));
      const counts = () => p.locator(".shelf .num").allTextContents();
      assert.deepEqual(await counts(), [String(drugs.length), "0", "0", "0", "0"], "the answer should not show before the drop");
      await scene();
      const moving = () => p.evaluate(() => document.getAnimations().some((a) => (a.effect as KeyframeEffect).target?.classList.contains("pill")));
      await p.waitForFunction(() => document.querySelector(".scene")?.getAttribute("data-ready") === "" && document.querySelector(".shelf:last-child .num")?.textContent !== "0" && !document.getAnimations().some((a) => (a.effect as KeyframeEffect).target?.classList.contains("pill")));
      const expected = SHELVES.map((_, i) => String(drugs.filter((d) => d.shelf === i && d.stage !== "Discontinued").length));
      assert.deepEqual(await counts(), expected);
      assert.equal(await p.locator(".scene .pill").count(), drugs.length);
      assert.equal(await p.locator(".scene .pill-ai").count(), drugs.filter((d) => d.aiDesigned).length);
      await p.locator(".shelf:last-child .pill").hover();
      const approved = drugs.find((d) => d.shelf === SHELVES.length - 1)!;
      await p.locator(".scene a", { hasText: approved.name }).waitFor();
      await p.locator(".shelf:last-child .pill").click();
      await opened(p);
      assert.equal(url(p).pathname, `/company/${approved.companyId}`);
      await p.goto(BASE, { waitUntil: "networkidle" });
      await scene();
      await p.waitForTimeout(300);
      assert.equal(await moving(), false, "it should not replay on a second visit");
    }));

  test("sharing starts from the page's own figures, for the site and for a company", () =>
    visit("/", async (p) => {
      const post = (within: string) => p.locator(within).getByRole("link", { name: "Post" });
      const sent = async (within: string) => new URL((await post(within).getAttribute("href"))!).searchParams;
      assert.ok((await sent(".depths")).get("text")!.includes(`${drugs.length} drugs`));
      await p.goto(`${BASE}/company/relay`);
      const company = await sent("main");
      assert.match(company.get("text")!, /^Relay Therapeutics\n[^]*Approved[^]*Designed by people/);
      assert.match(company.get("url")!, /\/company\/relay$/);
      await p.context().grantPermissions(["clipboard-read", "clipboard-write"]);
      await p.getByRole("button", { name: "Copy link" }).click();
      await p.getByRole("button", { name: "Copied" }).waitFor();
      assert.equal(await p.evaluate(() => navigator.clipboard.readText()), company.get("url"));
    }));

  test("with reduced motion the film is a still and the scene is simply there", () =>
    visit("/", async (p) => {
      assert.equal(await p.locator(".film video").evaluate((v: HTMLVideoElement) => v.src), "");
      assert.equal(await p.locator(".film-title").evaluateAll((all) => all.filter((e) => getComputedStyle(e).opacity === "1").length), 4);
      assert.ok(await p.getByRole("heading", { level: 1 }).isVisible());
      assert.equal(await p.evaluate(() => document.getAnimations().length), 0);
      assert.ok(await p.locator(".scene .pill").last().isVisible());
      assert.ok(await p.locator(".landing").getByRole("link", { name: "Post" }).isVisible());
    }, { reducedMotion: "reduce" }));

  test("search is kept in the address, through refresh, open and close", () =>
    visit("/", async (p) => {
      await p.locator("input[type=search]").pressSequentially("zasocitinib");
      assert.equal(await rowsIn(p), 1);
      await p.reload({ waitUntil: "networkidle" });
      assert.equal(await rowsIn(p), 1);
      await p.click("tbody th a");
      await opened(p);
      assert.match(p.url(), /\/company\/nimbus\?q=zasocitinib/);
      await p.keyboard.press("Escape");
      await closed(p);
      assert.equal(url(p).pathname + url(p).search, "/?q=zasocitinib");
      assert.match(await focused(p), /^Nimbus/);
      await p.goForward();
      await opened(p);
      await p.goBack();
      await closed(p);
      await p.getByRole("button", { name: "Clear filters" }).click();
      assert.equal(await rowsIn(p), total);
      assert.equal(url(p).search, "");
    }));

  test("a company opened directly, from an old share link or from the feed is a page of its own", async () => {
    const page = async (p: Page, name: string | RegExp) => {
      await p.getByRole("heading", { level: 1, name }).waitFor();
      assert.equal(await p.locator("dialog").count(), 0);
      assert.equal(await p.locator(".scene").count(), 0, "it should not repeat the whole table");
    };
    await visit("/?company=insilico", async (p) => {
      assert.equal(url(p).pathname, "/company/insilico");
      await page(p, "Insilico Medicine");
      await p.getByRole("link", { name: "Rentosertib (INS018_055)" }).first().click();
      await page(p, "Rentosertib (INS018_055)");
      await p.getByRole("navigation", { name: "Breadcrumb" }).getByRole("link", { name: "Insilico Medicine" }).click();
      await page(p, "Insilico Medicine");
    });
    await visit("/changelog", async (p) => {
      await p.locator("main li a").first().click();
      await page(p, /./);
      await p.goBack();
      await p.waitForURL("**/changelog");
    });
    await visit("/", async (p) => {
      await p.locator("tbody th a").first().click();
      await opened(p);
      await p.reload({ waitUntil: "networkidle" });
      await page(p, /./);
    });
  });

  test("search engines get one titled, described and linked page per company, drug and list", async () => {
    const seen = { title: new Map<string, string>(), description: new Map<string, string>() };
    const linked = new Set<string>(["/"]);
    const sitemap = await (await fetch(`${BASE}/sitemap.xml`)).text();
    assert.equal(sitemap.match(/<loc>/g)?.length, pages.length);
    assert.match(await (await fetch(`${BASE}/robots.txt`)).text(), /Allow: \/[^]*Sitemap: http/);
    const queue = [...pages];
    await Promise.all(Array.from({ length: 6 }, async () => {
      for (let at = queue.pop(); at; at = queue.pop()) {
        const { path } = at;
        const res = await fetch(BASE + path);
        const html = await res.text();
        assert.equal(res.status, 200, path);
        const first = (re: RegExp) => re.exec(html)?.[1] ?? "";
        assert.equal(html.match(/<h1[ >]/g)?.length, 1, `${path} needs exactly one main heading`);
        assert.equal(new URL(first(/rel="canonical" href="([^"]*)"/)).pathname, path);
        assert.match(first(/property="og:image" content="([^"]*)"/), /\/api\/og/, path);
        assert.doesNotMatch(html, /name="robots" content="noindex/, path);
        for (const [key, value] of [["title", first(/<title>(.*?)<\/title>/)], ["description", first(/name="description" content="([^"]*)"/)]] as const) {
          assert.ok(value.length > 20, `${path} has no ${key}`);
          assert.equal(seen[key].get(value), undefined, `${path} repeats the ${key} of ${seen[key].get(value)}`);
          seen[key].set(value, path);
        }
        for (const [, json] of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)) assert.equal(JSON.parse(json)["@context"], "https://schema.org");
        for (const [, to] of html.matchAll(/href="(\/[^"#?]*)/g)) linked.add(to);
      }
    }));
    assert.deepEqual(pages.map((p) => p.path).filter((p) => !linked.has(p)), [], "pages no other page links to");
  });

  test("unknown companies, filters and pages are handled", () =>
    visit("/?company=nope&stage=junk&sort=x", async (p) => {
      assert.equal(await p.locator("dialog").count(), 0);
      assert.equal(await rowsIn(p), total);
      for (const path of ["/nothing", "/company/nope"]) assert.equal((await fetch(BASE + path)).status, 404);
    }));

  test("keyboard: focus is always visible, stays in the drawer, and every control works", () =>
    visit("/", async (p) => {
      for (let i = 0; i < 45; i++) {
        await p.keyboard.press("Tab");
        const f = await p.evaluate(() => {
          const e = document.activeElement!, r = e.getBoundingClientRect(), s = getComputedStyle(e);
          return { label: e.ariaLabel ?? e.textContent, seen: r.width > 0 && r.bottom > 0 && r.top < innerHeight, ring: s.outlineStyle !== "none" && parseFloat(s.outlineWidth) >= 2 };
        });
        assert.ok(f.seen && f.ring, `focus lost at "${f.label}"`);
      }
      await p.locator("tbody th a").first().focus();
      await p.keyboard.press("Enter");
      await opened(p);
      for (let i = 0; i < 30; i++) {
        await p.keyboard.press("Tab");
        assert.ok(await p.evaluate(() => document.activeElement === document.body || !!document.activeElement!.closest("dialog")), "focus left the drawer");
      }
      await p.keyboard.press("Escape");
      await closed(p);
      await p.getByRole("checkbox").focus();
      await p.keyboard.press("Space");
      await p.waitForURL(/baseline=1/);
      await p.getByRole("button", { name: "Funding" }).focus();
      await p.keyboard.press("Enter");
      await p.waitForURL(/sort=funding/);
    }));

  test("without JavaScript the table and company pages still read and link", async () => {
    await visit("/", async (p) => assert.equal(await rowsIn(p), total), { javaScriptEnabled: false });
    await visit("/company/relay", async (p) => {
      assert.ok(await p.getByRole("heading", { name: "Relay Therapeutics" }).isVisible());
      await p.getByRole("navigation", { name: "Breadcrumb" }).getByRole("link", { name: "Companies" }).click();
      await p.waitForURL(`${BASE}/`);
    }, { javaScriptEnabled: false });
    await visit(`/drug/${assets[0].asset_id}`, async (p) => assert.ok(await p.getByRole("heading", { level: 1, name: assets[0].name }).isVisible()), { javaScriptEnabled: false });
  });

  for (const width of [320, 390, 768, 1440]) {
    test(`${width}px: nothing overflows, jumps or is too small to tap`, async () => {
      await Promise.all(["/", "/?baseline=1", "/#nimbus", "/company/nimbus", "/drug/nimbus-zasocitinib-tak-279", "/drugs", "/answers", "/changelog", "/methodology"].map(async (path) => {
        const context = { viewport: { width, height: 844 }, isMobile: width < 768, hasTouch: width < 1000 };
        await visit(path, async (p) => {
          if (path === "/#nimbus") { // the same company, over the table
            await p.locator("tbody th a", { hasText: "Nimbus" }).click();
            await opened(p);
          }
          const r = await p.evaluate(async (width) => {
            await Promise.all(document.querySelector("dialog")?.getAnimations().map((a) => a.finished) ?? []); // measured at rest, not mid-slide
            const shift = await new Promise<number>((done) => {
              let sum = 0;
              new PerformanceObserver((l) => l.getEntries().forEach((e) => (sum += (e as unknown as { value: number }).value))).observe({ type: "layout-shift", buffered: true });
              setTimeout(() => done(sum), 200);
            });
            const small = [...(document.querySelector("dialog") ?? document).querySelectorAll("a, button, select, summary, input:not([type=checkbox])")].filter((e) => {
              const box = e.getBoundingClientRect(), css = getComputedStyle(e);
              // Links inside a sentence and links stretched over a row are exempt.
              return box.height > 0 && box.height < 44 && css.display !== "inline" && getComputedStyle(e, "::after").position !== "absolute";
            });
            // Compared with the screen, not innerWidth: phones widen innerWidth to fit overflowing content.
            const overflow = document.documentElement.scrollWidth - width;
            const drawer = document.querySelector("dialog")?.getBoundingClientRect();
            const cut = drawer ? Math.max(-drawer.left, drawer.right - width) : 0;
            return { shift, overflow, cut, small: small.map((e) => e.textContent) };
          }, width);
          assert.ok(r.overflow <= 0, `${path} overflows by ${r.overflow}px`);
          assert.ok(r.cut <= 0, `${path} drawer is cut off by ${r.cut}px`);
          assert.deepEqual(r.small, [], path);
          assert.ok(r.shift < 0.01, `${path} shifts by ${r.shift}`);
        }, context);
      }));
    });
  }
});
