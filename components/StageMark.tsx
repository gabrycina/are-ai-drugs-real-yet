import { bucketOf, type StageBucket } from "@/lib/derive";
import { STAGE_RANK, type Stage } from "@/lib/schema";

export const BUCKET_BG: Record<StageBucket, string> = {
  Preclinical: "bg-stage-0",
  "Early Trials (Ph 1–2)": "bg-stage-1",
  "Final Trial (Ph 3)": "bg-stage-2",
  Approved: "bg-stage-3",
  Discontinued: "bg-stage-x",
};

const pos = (s: Stage) => (Math.max(STAGE_RANK[s], 0) / STAGE_RANK.Approved) * 100;

/** Stage name over a preclinical-to-approved track; the diamond is the optional pharma baseline. */
export function StageMark({ stage, baseline }: { stage: Stage; baseline?: Stage }) {
  const bg = BUCKET_BG[bucketOf(stage)];
  return (
    <div>
      <span>{stage}</span>
      <div className="relative mt-1.5 h-1.5 max-w-48 rounded-full bg-[#e6ebef]" aria-hidden>
        {stage !== "Discontinued" && <div className={`${bg} h-full rounded-full`} style={{ width: `max(${pos(stage)}%, 0.375rem)` }} />}
        {baseline && <span className="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rotate-45 border-2 border-white bg-ink ring-1 ring-ink" style={{ left: `${pos(baseline)}%` }} />}
      </div>
      {baseline && <span className="mt-1.5 block text-sm text-muted">Baseline: {baseline}</span>}
    </div>
  );
}
