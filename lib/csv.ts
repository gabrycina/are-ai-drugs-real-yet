import { sync } from "./data";
import { SITE } from "./site";

export const cell = (v: unknown) => {
  let s = v == null ? "" : Array.isArray(v) ? v.join("; ") : String(v);
  if (/^[=+@\t\r-]/.test(s) && typeof v !== "number") s = `'${s}`; // stop spreadsheets running cells as formulas
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function csvResponse(name: string, cols: string[], rows: Record<string, unknown>[]) {
  const head = `# ${SITE.name} | ${name} | synced ${sync.last_synced_at} | ${SITE.license} | ${SITE.repo}`;
  const body = [head, cols.join(","), ...rows.map((r) => cols.map((c) => cell(r[c])).join(","))].join("\n");
  return new Response(body + "\n", {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="ai-drugs-${name}-${sync.last_synced_at.slice(0, 10)}.csv"`,
    },
  });
}
