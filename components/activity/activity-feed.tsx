"use client";
import { cn } from "@/lib/utils";
import { Check, FileText, Search, X } from "lucide-react";
import React, { useState } from "react";
import { type Activity, type ActivityRun, isActive } from "./use-activity";

const label: Record<string, string> = {
  waiting: "Waiting",
  queued: "Waiting",
  sending: "Running",
  running: "Running",
  retrying: "Retrying",
  succeeded: "Done",
  failed: "Failed",
  skipped: "Skipped",
};

function Marker({ status }: { status: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "relative z-10 grid size-[18px] place-items-center rounded-full border-2 border-input bg-card",
        status === "succeeded" && "border-success bg-success text-background",
        status === "failed" && "border-destructive bg-destructive text-background",
        status === "sending" && "animate-spin border-sun border-r-transparent motion-reduce:animate-none",
      )}
    >
      {status === "succeeded" && <Check className="size-3" strokeWidth={3} />}
      {status === "failed" && <X className="size-3" strokeWidth={3} />}
    </span>
  );
}

function Job({ name, status, detail }: { name: string; status: string; detail?: string | null }) {
  return (
    <li className="relative grid grid-cols-[18px_1fr_auto] gap-x-2.5 py-1.5 [&:not(:last-child)]:before:absolute [&:not(:last-child)]:before:left-2 [&:not(:last-child)]:before:top-6 [&:not(:last-child)]:before:h-[calc(100%-18px)] [&:not(:last-child)]:before:w-0.5 [&:not(:last-child)]:before:bg-border">
      <Marker status={status} />
      <span className="min-w-0 text-sm">
        {name}
        {detail && (
          <span className={cn("block text-xs text-muted-foreground", status === "failed" && "text-destructive")}>
            {detail}
          </span>
        )}
      </span>
      <span className={cn("text-xs text-muted-foreground", status === "sending" && "text-sun")}>
        {label[status] ?? status}
      </span>
    </li>
  );
}

function ago(date: string) {
  const s = Math.max(0, (Date.now() - new Date(date).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

/** One card per file, listing every workflow it started. */
function FileCard({ runs }: { runs: ActivityRun[] }) {
  const running = runs.some((r) => isActive(r.status));
  const failed = runs.some((r) => r.status === "failed");
  const nothingSent = runs.every((r) => r.steps.every((s) => s.type === "Condition" || s.status === "skipped"));
  const [open, setOpen] = useState<boolean | null>(null);
  // running and failed cards stay open unless closed by hand
  const expanded = open ?? (running || failed || Date.now() - new Date(runs[0].createdAt).getTime() < 60_000);
  const state = running ? "Running" : failed ? "Failed" : nothingSent ? "Skipped" : "Done";

  return (
    <li
      className={cn(
        "rounded-xl border bg-card animate-in fade-in slide-in-from-top-2 motion-reduce:animate-none",
        running && "border-sun/60",
        failed && !running && "border-destructive/60",
      )}
    >
      <button
        aria-expanded={expanded}
        onClick={() => setOpen(!expanded)}
        className="flex w-full items-center gap-3 p-3 text-left"
      >
        <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-input bg-accent text-primary">
          <FileText className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium">{runs[0].fileName}</span>
          <span className="block text-xs text-muted-foreground" suppressHydrationWarning>
            {ago(runs[0].createdAt)}
          </span>
        </span>
        <span
          className={cn(
            "rounded-full border border-input px-2 py-0.5 text-xs text-muted-foreground",
            state === "Running" && "border-sun bg-sun text-background",
            state === "Failed" && "text-destructive",
            state === "Done" && "text-success",
          )}
        >
          {state}
        </span>
      </button>
      {expanded && (
        <div className="px-3 pb-3">
          {runs.map((run) => (
            <div key={run.id} className="pt-1">
              <p className="pb-1 text-xs text-muted-foreground">{run.workflow.name}</p>
              <ol>
                <Job name="File captured" status="succeeded" />
                {run.steps.map((s) => (
                  <Job
                    key={s.nodeId}
                    name={s.type === "Condition" ? "Check condition" : s.type === "Notion" ? "Add to Notion" : `Send to ${s.type}`}
                    status={s.status}
                    detail={s.detail}
                  />
                ))}
                {!run.steps.length && <Job name="Starting" status={run.status} />}
              </ol>
            </div>
          ))}
        </div>
      )}
      {runs[0].fileUrl && !runs[0].triggerKey.startsWith("test-") && expanded && (
        <a
          href={runs[0].fileUrl}
          target="_blank"
          rel="noreferrer"
          className="block border-t px-3 py-2 text-xs text-muted-foreground hover:text-foreground"
        >
          Open in Drive
        </a>
      )}
    </li>
  );
}

export default function ActivityFeed({ data, error }: { data: Activity | null; error: boolean }) {
  const [query, setQuery] = useState("");

  const files = new Map<string, ActivityRun[]>();
  for (const run of data?.runs ?? []) {
    if (!run.fileName.toLowerCase().includes(query.toLowerCase())) continue;
    files.set(run.triggerKey, [...(files.get(run.triggerKey) ?? []), run]);
  }

  return (
    <div className="flex flex-col gap-2.5">
      <label className="flex items-center gap-2 rounded-lg border px-3 py-2 text-muted-foreground focus-within:border-ring">
        <Search className="size-4" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search files"
          aria-label="Search files"
          className="w-full bg-transparent text-sm text-foreground outline-none"
        />
      </label>
      {error && <p role="alert" className="text-sm text-destructive">Could not refresh activity. Trying again.</p>}
      {!data && !error && <p className="text-sm text-muted-foreground">Loading activity</p>}
      {data && !files.size && (
        <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
          {query
            ? "No file matches that search."
            : data.listening
              ? "Add a new file to your Drive and it will appear here."
              : "Turn a workflow on, then add a file to your Drive."}
        </p>
      )}
      <ul className="flex flex-col gap-2.5" aria-live="polite">
        {[...files].map(([key, runs]) => (
          <FileCard key={key} runs={runs} />
        ))}
      </ul>
    </div>
  );
}

export function ListeningStatus({ data }: { data: Activity | null }) {
  return (
    <span className="flex items-center gap-2 text-xs text-muted-foreground">
      <span className={cn("size-1.5 rounded-full bg-muted-foreground", data?.listening && "bg-success")} />
      {!data
        ? "Checking"
        : data.listening
          ? "Listening to your Drive"
          : data.published
            ? "Not listening. Turn a workflow off and on again."
            : "All workflows are off"}
    </span>
  );
}
