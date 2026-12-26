import type { ActivityRun } from "@/components/activity/use-activity";
import { cn } from "@/lib/utils";
import React from "react";

/** How the latest runs of this workflow ended. */
export default function RunHealth({ runs }: { runs: ActivityRun[] }) {
  const done = runs.filter((r) => r.status === "succeeded" || r.status === "failed");
  if (!done.length) return null;
  const failed = done.filter((r) => r.status === "failed").length;
  const summary = `${done.length} finished ${done.length === 1 ? "run" : "runs"}, ${failed} failed`;
  return (
    <section aria-label="Run health" className="pointer-events-none absolute left-3 top-3 hidden rounded-xl border bg-side p-3 text-xs sm:block">
      <p className="pb-2 text-sm font-semibold">Recent runs</p>
      <div aria-hidden className="flex gap-0.5">
        {[...done].reverse().map((r) => (
          <span key={r.id} className={cn("h-6 w-1.5 rounded-sm", r.status === "failed" ? "bg-destructive" : "bg-muted-foreground/60")} />
        ))}
      </div>
      <p className="pt-2 text-muted-foreground">{summary}</p>
    </section>
  );
}
