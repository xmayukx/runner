"use client";
import { useEffect, useState } from "react";

export type ActivityStep = { nodeId: string; type: string; status: string; detail: string | null; durationMs: number | null };
export type ActivityRun = {
  id: string;
  workflowId: string;
  triggerKey: string;
  fileName: string;
  fileUrl: string | null;
  status: string;
  createdAt: string;
  workflow: { name: string };
  steps: ActivityStep[];
};
export type Activity = { published: number; listening: boolean; runs: ActivityRun[] };

export const RUN_LIMIT = 50;

// the last answer, so coming back to a page shows it straight away
const cache = new Map<string, Activity>();

/** Forget it on leaving the app, so another sign-in never sees it. */
export const clearActivityCache = () => cache.clear();

export const isActive = (status: string) => ["queued", "running", "retrying"].includes(status);

/** Polls while the tab is visible: quickly while something is running. */
export function useActivity(workflowId?: string) {
  const [data, setData] = useState<Activity | null>(() => cache.get(workflowId ?? "") ?? null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    let busy = false;
    const load = async () => {
      clearTimeout(timer);
      if (stopped || busy) return;
      busy = true;
      let delay = 4000;
      if (document.visibilityState === "visible") {
        try {
          const res = await fetch(workflowId ? `/api/activity?workflow=${workflowId}` : "/api/activity", { cache: "no-store" });
          if (!res.ok) throw new Error(String(res.status));
          const next: Activity = await res.json();
          if (stopped) return;
          cache.set(workflowId ?? "", next);
          setData(next);
          setError(false);
          if (next.runs.some((r) => isActive(r.status))) delay = 1500;
        } catch {
          setError(true);
        }
      }
      busy = false;
      if (!stopped) timer = setTimeout(load, delay);
    };
    void load();
    document.addEventListener("visibilitychange", load);
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", load);
    };
  }, [workflowId]);

  return { data, error };
}
