const WORKFLOW = "https://api.github.com/repos/gabrycina/are-ai-drugs-real-yet/actions/workflows/daily-sync.yml/dispatches";

/** Called by Vercel's timer (vercel.json). Starts the Daily sync job on GitHub, whose own timer is unreliable. */
export async function GET(req: Request) {
  const { CRON_SECRET, GITHUB_SYNC_TOKEN } = process.env;
  if (!CRON_SECRET || req.headers.get("authorization") !== `Bearer ${CRON_SECRET}`) return new Response("Unauthorized", { status: 401 });

  const res = await fetch(WORKFLOW, {
    method: "POST",
    headers: { Authorization: `Bearer ${GITHUB_SYNC_TOKEN}`, Accept: "application/vnd.github+json", "User-Agent": "sync-trigger" },
    body: JSON.stringify({ ref: "main" }),
  });
  if (res.ok) return new Response("Sync started");
  console.error(`GitHub refused to start the sync: ${res.status} ${await res.text()}`);
  return new Response("GitHub refused to start the sync", { status: 502 });
}
