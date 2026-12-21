import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { GET } from "../app/api/sync/route";

const realFetch = globalThis.fetch;
const call = (auth?: string) => GET(new Request("https://x.test/api/sync", { headers: auth ? { authorization: auth } : {} }));
let sent: { url: string; auth: string | null }[] = [];
const github = (status: number) => {
  sent = [];
  globalThis.fetch = async (url, init) => {
    sent.push({ url: String(url), auth: new Headers(init?.headers).get("authorization") });
    return new Response(status === 204 ? null : "Bad credentials", { status });
  };
};
afterEach(() => { globalThis.fetch = realFetch; delete process.env.CRON_SECRET; delete process.env.GITHUB_SYNC_TOKEN; });

test("strangers cannot start a sync", async () => {
  github(204);
  assert.equal((await call()).status, 401);
  assert.equal((await call("Bearer undefined")).status, 401, "an unset secret must not match");
  process.env.CRON_SECRET = "right";
  assert.equal((await call("Bearer wrong")).status, 401);
  assert.equal(sent.length, 0);
});

test("Vercel's timer starts the workflow, and a refusal by GitHub is reported", async () => {
  Object.assign(process.env, { CRON_SECRET: "right", GITHUB_SYNC_TOKEN: "key" });
  github(204);
  assert.equal((await call("Bearer right")).status, 200);
  assert.deepEqual(sent.map((s) => s.auth), ["Bearer key"]);
  assert.match(sent[0].url, /daily-sync\.yml\/dispatches$/);
  github(401);
  assert.equal((await call("Bearer right")).status, 502);
});
