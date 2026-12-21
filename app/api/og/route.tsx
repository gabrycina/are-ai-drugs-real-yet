import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { assets, rows, sync } from "@/lib/data";
import { STAGE_BUCKETS, bucketOf, type StageBucket } from "@/lib/derive";
import { SITE } from "@/lib/site";
import { day, headline, summarize, usd } from "@/lib/view";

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
const fonts = Promise.all([font("SourceSerif4-SemiBold.ttf"), font("SourceSans3-Regular.ttf")]);

export async function GET(req: NextRequest) {
  const row = rows.find((r) => r.id === req.nextUrl.searchParams.get("company"));
  const s = summarize(rows);
  // Always drugs, as in the headline. The home page's bar of companies is labelled as such.
  const own = row ? assets.filter((a) => a.company_id === row.id) : assets;
  const counts = Object.fromEntries(STAGE_BUCKETS.map((b) => [b, own.filter((a) => bucketOf(a.stage) === b).length])) as Record<StageBucket, number>;
  const stats = row
    ? [[row.stage, "Highest stage"], [String(row.assets), row.assets === 1 ? "Drug" : "Drugs"], [String(row.trials), row.trials === 1 ? "Registered trial" : "Registered trials"]]
    : [[String(s.companies), "Companies"], [usd(s.capital), `Capital, ${s.funded} sourced`], [String(s.generativeApproved), "Generative-AI approvals"]];

  const [serif, sans] = await fonts;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", fontFamily: "Sans", background: "#fdfefe", color: INK, padding: "52px 64px", borderTop: `14px solid ${INK}` }}>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 26, color: MUTED }}>{SITE.name}</div>
          <div style={{ display: "flex", flexDirection: "column", fontFamily: "Serif", fontSize: !row || row.name.length > 26 ? 60 : 80, lineHeight: 1.15, letterSpacing: -1.5, marginTop: 6 }}>
            {(row ? [row.name] : headline(s.drugs, s.approved)).map((line) => <div key={line}>{line}</div>)}
          </div>
          {row && (
            <div style={{ display: "flex", fontSize: 28, color: MUTED, marginTop: 6 }}>
              {[`Founded ${row.founded}`, row.status, row.lead && `Lead drug ${row.lead.name}`].filter(Boolean).join(", ")}
            </div>
          )}
        </div>
        <div style={{ display: "flex" }}>
          {stats.map(([value, label]) => <Stat key={label} value={value} label={label} />)}
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", height: 44, width: "100%", fontSize: 28, color: MUTED }}>
            {row && !own.length && "No trials registered on ClinicalTrials.gov"}
            {STAGE_BUCKETS.map((b, i) => counts[b] ? <div key={b} style={{ display: "flex", flexGrow: counts[b], flexBasis: 0, background: FILL[i], marginRight: 3 }} /> : null)}
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", marginTop: 14, fontSize: 21 }}>
            {STAGE_BUCKETS.map((b, i) => counts[b] ? (
              <div key={b} style={{ display: "flex", alignItems: "center", marginRight: 26 }}>
                <div style={{ width: 15, height: 15, background: FILL[i], marginRight: 8 }} />{`${b} ${counts[b]}`}
              </div>
            ) : null)}
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 21, color: MUTED }}>
          <span>{`ClinicalTrials.gov + openFDA, synced ${day(sync.last_synced_at)}`}</span><span>{SITE.handle}</span>
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts: [{ name: "Serif", data: serif, weight: 600 }, { name: "Sans", data: sans, weight: 400 }], headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" } },
  );
}
