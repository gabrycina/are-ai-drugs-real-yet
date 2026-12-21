import { STAGE_RANK, type Stage } from "@/lib/constants";
import { bucketOf, type StageBucket } from "@/lib/derive";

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
  return (
    <div>
      {stage}
      <div className="relative mt-1 h-1.5 max-w-48 rounded-full bg-rule" aria-hidden>
        {stage !== "Discontinued" && <div className={`${BUCKET_BG[bucketOf(stage)]} h-full min-w-1.5 rounded-full`} style={{ width: `${pos(stage)}%` }} />}
        {baseline && <span className="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rotate-45 border-2 border-paper bg-ink ring-1 ring-ink" style={{ left: `${pos(baseline)}%` }} />}
      </div>
      {baseline && <p className="mt-1 text-sm text-muted">Baseline {baseline}</p>}
    </div>
  );
}
