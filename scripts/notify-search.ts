/**
 * Tells Bing, and the search engines that share its feed (IndexNow), which pages changed today.
 *   npm run notify-search            # pages whose facts changed today
 *   npm run notify-search -- --all   # every page, after a redesign
 * Google does not take part; it reads the sitemap. The key is public by design: it proves we control the site.
 */
import { pages } from "../lib/pages";
import { SITE } from "../lib/site";

const KEY = "4f13decc73b772df463104039a0b2dec";

async function main() {
  const today = new Date().toISOString().slice(0, 10);
  const urlList = pages.filter((p) => process.argv.includes("--all") || p.changed === today).map((p) => SITE.url + p.path);
  if (!SITE.url.startsWith("https://")) throw new Error("set NEXT_PUBLIC_SITE_URL to the live address");
  if (!urlList.length) return console.log("nothing changed today");
  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: new URL(SITE.url).host, key: KEY, urlList }),
  });
  if (!res.ok) throw new Error(`IndexNow answered ${res.status} ${await res.text()}`);
  console.log(`told search engines about ${urlList.length} page(s)`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
