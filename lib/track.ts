const token = process.env.NEXT_PUBLIC_POSTHOG_PROJECT_TOKEN;

/**
 * Counts visits with PostHog, without cookies or anything else stored on the
 * visitor's device. Page views, page leaves and clicks are automatic. Loaded
 * after the page, so the film never waits for it, and absent without a token.
 */
async function start() {
  if (document.readyState !== "complete") await new Promise((done) => addEventListener("load", done, { once: true }));
  const { default: posthog } = await import("posthog-js");
  return posthog.init(token!, {
    api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST ?? "https://eu.i.posthog.com",
    defaults: "2026-08-30",
    cookieless_mode: "always",
    capture_performance: { web_vitals: true },
    disable_session_recording: true,
    disable_surveys: true,
  });
}

const client = token && typeof window !== "undefined" ? start().catch(() => undefined) : undefined; // often stopped by an ad blocker

/** The two things worth knowing that clicks and page views cannot say. */
export function track(event: "reached_data" | "shared", props?: { how: "sheet" | "x" | "linkedin" | "copy"; url: string }) {
  void client?.then((posthog) => posthog?.capture(event, props));
}
