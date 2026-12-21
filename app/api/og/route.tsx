import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { assets, companies, sync } from "@/lib/data";
import { STAGE_BUCKETS } from "@/lib/derive";
import { SITE } from "@/lib/site";
import { day, leadAsset, summarize, usd } from "@/lib/view";

const FILL = ["#86b6ef", "#3987e5", "#1c5cab", "#0d366b", "#a9b1b9"];
const INK = "#14212e";
const MUTED = "#566473";

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", flexGrow: 1, flexBasis: 0, paddingRight: 16 }}>
      <div style={{ fontSize: 60, letterSpacing: -2 }}>{value}</div>
      <div style={{ fontSize: 24, color: MUTED }}>{label}</div>
    </div>
  );
}

export function GET(req: NextRequest) {
  const c = companies.find((x) => x.id === req.nextUrl.searchParams.get("company"));
  const own = c ? assets.filter((a) => a.company_id === c.id) : assets;
  const s = summarize(c ? [c] : companies, own);
  const lead = c && leadAsset(own);
  const counts = c ? s.assetStages : s.companyStages;
  const total = c ? s.assets : s.companies;

  const stats = c
    ? [[c.highest_stage, "Highest stage"], [String(s.assets), "Drug assets"], [String(s.trials), "Registered trials"]]
    : [[String(s.companies), "Companies"], [usd(s.capital), `Capital, ${s.funded} sourced`], [String(s.approved), "FDA approvals"], [String(s.generativeApproved), "Generative-AI approvals"]];

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#fff", color: INK, padding: "52px 64px", borderTop: `14px solid ${FILL[3]}` }}>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 26, color: MUTED }}>{c ? SITE.name : "AI-first drug companies, checked against public registries"}</div>
          <div style={{ display: "flex", fontSize: c && c.name.length > 26 ? 56 : 76, letterSpacing: -2.5, marginTop: 6 }}>{c ? c.name : SITE.name}</div>
          {c && (
            <div style={{ display: "flex", fontSize: 28, color: MUTED, marginTop: 6 }}>
              {[`Founded ${c.founded_year}`, c.ticker ?? c.status, lead && `Lead: ${lead.name}`].filter(Boolean).join("  /  ")}
            </div>
          )}
        </div>
        <div style={{ display: "flex" }}>
          {stats.map(([value, label]) => <Stat key={label} value={value} label={label} />)}
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", height: 44, width: "100%", background: total ? "#fff" : "#f3f6f8" }}>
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
    { width: 1200, height: 630, headers: { "Cache-Control": "public, max-age=3600, s-maxage=86400" } },
  );
}
