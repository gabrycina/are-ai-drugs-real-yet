import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { STAGE_RANK } from "@/lib/constants";
import { assets, companies, rows, sync } from "@/lib/data";
import { STAGE_BUCKETS, bucketOf, reachedStage } from "@/lib/derive";
import { SITE } from "@/lib/site";
import { DESIGNER, day } from "@/lib/view";

// Satori cannot read CSS variables: these repeat the tokens in globals.css.
const FILL = ["#86b6ef", "#3987e5", "#1c5cab", "#d9480f", "#a9b1b9"];
const INK = "#14212e";
const MUTED = "#566473";

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", flexGrow: 1, flexBasis: 0, paddingRight: 16 }}>
      <div style={{ fontSize: 60 }}>{value}</div>
      <div style={{ fontSize: 24, color: MUTED }}>{label}</div>
    </div>
  );
}

const font = (file: string) => readFile(join(process.cwd(), "assets", file));
const files = Promise.all([font("InstrumentSans-Medium.ttf"), font("SourceSans3-Regular.ttf"), font("share.jpg")]);
const HEADERS = { "Cache-Control": "public, max-age=3600, s-maxage=86400" };

type Card = { title: string; line: string; stats: [string, string][]; bars: { fill: string; size: number; label?: string }[]; empty?: string };

function companyCard(id: string | null): Card | undefined {
  const row = rows.find((r) => r.id === id);
  if (!row) return;
  const own = assets.filter((a) => a.company_id === row.id);
  return {
    title: row.name,
    line: [`Founded ${row.founded}`, row.status, row.lead && `Lead drug ${row.lead.name}`].filter(Boolean).join(", "),
    stats: [[row.stage, "Highest stage"], [String(row.assets), row.assets === 1 ? "Drug" : "Drugs"], [String(row.trials), row.trials === 1 ? "Registered trial" : "Registered trials"]],
    bars: STAGE_BUCKETS.map((b, i) => ({ fill: FILL[i], size: own.filter((a) => bucketOf(a.stage) === b).length, label: b })).filter((b) => b.size).map((b) => ({ ...b, label: `${b.label} ${b.size}` })),
    empty: "No trials registered on ClinicalTrials.gov",
  };
}

function drugCard(id: string | null): Card | undefined {
  const a = assets.find((x) => x.asset_id === id);
  if (!a) return;
  const reached = reachedStage(a), done = Math.max(STAGE_RANK[reached], 0.2), left = STAGE_RANK.Approved - done;
  const maker = DESIGNER[a.ai_attribution];
  return {
    title: a.name,
    line: `${companies.find((c) => c.id === a.company_id)!.name}, ${a.indication}`,
    stats: [[a.stage === "Discontinued" ? "Dropped" : a.stage, a.stage === "Discontinued" ? `Reached ${reached}` : "Stage"], [String(a.trials.length), a.trials.length === 1 ? "Registered trial" : "Registered trials"]],
    bars: [{ fill: FILL[STAGE_BUCKETS.indexOf(bucketOf(a.stage))], size: done, label: `Designed by ${maker}${a.attribution_basis === "Curated" ? "" : " (unchecked)"}` }, ...(left > 0 ? [{ fill: "#d8dee4", size: left }] : [])],
  };
}

export async function GET(req: NextRequest) {
  const ask = req.nextUrl.searchParams;
  const card = drugCard(ask.get("drug")) ?? companyCard(ask.get("company"));
  const [display, sans, still] = await files;
  const fonts = [{ name: "Display", data: display, weight: 500 as const }, { name: "Sans", data: sans, weight: 400 as const }];

  // The site's own card is a capture of the opening, because light-blended lettering cannot be drawn here.
  if (!card) return new Response(new Uint8Array(still), { headers: { ...HEADERS, "Content-Type": "image/jpeg" } });

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", fontFamily: "Sans", background: "#fdfefe", color: INK, padding: "52px 64px", borderTop: `14px solid ${INK}` }}>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 26, color: MUTED }}>{SITE.name}</div>
          <div style={{ display: "flex", flexDirection: "column", fontFamily: "Display", fontSize: card.title.length > 26 ? 60 : 80, lineHeight: 1.15, letterSpacing: -3, marginTop: 6 }}>{card.title}</div>
          <div style={{ display: "flex", fontSize: 28, color: MUTED, marginTop: 6 }}>{card.line}</div>
        </div>
        <div style={{ display: "flex" }}>
          {card.stats.map(([value, label]) => <Stat key={label} value={value} label={label} />)}
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", height: 44, width: "100%", fontSize: 28, color: MUTED }}>
            {!card.bars.length && card.empty}
            {card.bars.map((b, i) => <div key={i} style={{ display: "flex", flexGrow: b.size, flexBasis: 0, background: b.fill, marginRight: 3 }} />)}
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", marginTop: 14, fontSize: 21 }}>
            {card.bars.map((b) => b.label ? (
              <div key={b.label} style={{ display: "flex", alignItems: "center", marginRight: 26 }}>
                <div style={{ width: 15, height: 15, background: b.fill, marginRight: 8 }} />{b.label}
              </div>
            ) : null)}
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 21, color: MUTED }}>
          <span>{`ClinicalTrials.gov + openFDA, synced ${day(sync.last_synced_at)}`}</span><span>{SITE.handle}</span>
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts, headers: HEADERS },
  );
}
