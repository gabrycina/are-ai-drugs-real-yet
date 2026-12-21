import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { assets, rows, sync } from "@/lib/data";
import { STAGE_BUCKETS, bucketOf, type StageBucket } from "@/lib/derive";
import { SITE } from "@/lib/site";
import { day, summarize } from "@/lib/view";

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

export async function GET(req: NextRequest) {
  const row = rows.find((r) => r.id === req.nextUrl.searchParams.get("company"));
  const [display, sans, still] = await files;
  const fonts = [{ name: "Display", data: display, weight: 500 as const }, { name: "Sans", data: sans, weight: 400 as const }];

  if (!row) {
    const s = summarize(rows);
    const figures = [[s.drugs, "drugs"], [s.approved, "approved"], [s.generativeApproved, "AI-designed approvals"]] as const;
    return new ImageResponse(
      (
        <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "Display", fontSize: 112, letterSpacing: -5, color: "#eaf4f1" }}>
          {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- drawn into a picture, not a page */}
          <img src={`data:image/jpeg;base64,${still.toString("base64")}`} width={1200} height={630} style={{ position: "absolute", top: 0, left: 0 }} />
          {"Are AI drugs real yet?".split(" ").map((word) => <span key={word} style={{ margin: "0 12px" }}>{word}</span>)}
          <div style={{ position: "absolute", left: 0, right: 0, bottom: 48, display: "flex", justifyContent: "center", fontFamily: "Sans", fontSize: 32, letterSpacing: 0 }}>
            {figures.map(([n, label]) => (
              <div key={label} style={{ display: "flex", alignItems: "baseline", margin: "0 32px" }}>
                <span style={{ fontFamily: "Display", fontSize: 60, letterSpacing: -2, marginRight: 12, color: label === "approved" ? "#ff7d45" : "#eaf4f1" }}>{n}</span>{label}
              </div>
            ))}
          </div>
        </div>
      ),
      { width: 1200, height: 630, fonts, headers: HEADERS },
    );
  }

  const own = assets.filter((a) => a.company_id === row.id);
  const counts = Object.fromEntries(STAGE_BUCKETS.map((b) => [b, own.filter((a) => bucketOf(a.stage) === b).length])) as Record<StageBucket, number>;
  const stats = [[row.stage, "Highest stage"], [String(row.assets), row.assets === 1 ? "Drug" : "Drugs"], [String(row.trials), row.trials === 1 ? "Registered trial" : "Registered trials"]];

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", fontFamily: "Sans", background: "#fdfefe", color: INK, padding: "52px 64px", borderTop: `14px solid ${INK}` }}>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 26, color: MUTED }}>{SITE.name}</div>
          <div style={{ display: "flex", flexDirection: "column", fontFamily: "Display", fontSize: row.name.length > 26 ? 60 : 80, lineHeight: 1.15, letterSpacing: -3, marginTop: 6 }}>
            {row.name}
          </div>
          <div style={{ display: "flex", fontSize: 28, color: MUTED, marginTop: 6 }}>
            {[`Founded ${row.founded}`, row.status, row.lead && `Lead drug ${row.lead.name}`].filter(Boolean).join(", ")}
          </div>
        </div>
        <div style={{ display: "flex" }}>
          {stats.map(([value, label]) => <Stat key={label} value={value} label={label} />)}
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", height: 44, width: "100%", fontSize: 28, color: MUTED }}>
            {!own.length && "No trials registered on ClinicalTrials.gov"}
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
    { width: 1200, height: 630, fonts, headers: HEADERS },
  );
}
