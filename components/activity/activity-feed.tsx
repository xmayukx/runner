"use client";
import Filters from "@/components/global/filters";
import SearchField from "@/components/global/search-field";
import { ago } from "@/lib/ago";
import { duration } from "@/lib/blocks";
import { cn } from "@/lib/utils";
import { Check, FileText, X } from "lucide-react";
import React, { useState } from "react";
import { type Activity, type ActivityRun, isActive, RUN_LIMIT } from "./use-activity";

const label: Record<string, string> = {
  waiting: "Waiting",
  queued: "Waiting",
  sending: "Running",
  running: "Running",
  retrying: "Retrying",
  succeeded: "Done",
  failed: "Failed",
  skipped: "Skipped",
  sleeping: "Waiting",
  held: "Held",
};

function Marker({ status }: { status: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "relative z-10 grid size-[18px] place-items-center rounded-full border-2 border-input bg-card",
        status === "succeeded" && "border-success bg-success text-background",
        status === "failed" && "border-destructive bg-destructive text-background",
        (status === "sleeping" || status === "held") && "border-muted-foreground",
        status === "sending" && "animate-spin border-foreground border-r-transparent motion-reduce:animate-none",
      )}
    >
      {status === "succeeded" && <Check className="size-3" strokeWidth={3} />}
      {status === "failed" && <X className="size-3" strokeWidth={3} />}
    </span>
  );
}

function Job({ name, status, detail, ms }: { name: string; status: string; detail?: string | null; ms?: number | null }) {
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
      <span className={cn("text-xs text-muted-foreground", status === "sending" && "text-foreground")}>
        {label[status] ?? status}
        {ms != null && ` · ${duration(ms)}`}
      </span>
    </li>
  );
}

const jobName: Record<string, string> = {
  Condition: "Check condition",
  Wait: "Wait",
  "Daily Digest": "Daily digest",
  Notion: "Add to Notion",
  "Custom Webhook": "Send to webhook",
};

// these decide what happens but send nothing
const CONTROL = ["Condition", "Wait", "Daily Digest"];

// a sleeping step stores when it wakes
const jobDetail = (status: string, detail: string | null) =>
  status === "sleeping" && detail
    ? `Continues at ${new Date(detail).toLocaleString("en-GB", { weekday: "short", hour: "2-digit", minute: "2-digit" })}`
    : detail;

/** One card per file, listing every workflow it started. */
function FileCard({ runs }: { runs: ActivityRun[] }) {
  const running = runs.some((r) => isActive(r.status));
  const failed = runs.some((r) => r.status === "failed");
  const nothingSent = runs.every((r) => r.steps.every((s) => CONTROL.includes(s.type) || s.status === "skipped"));
  const [open, setOpen] = useState<boolean | null>(null);
  // running and failed cards stay open unless closed by hand
  const expanded = open ?? (running || failed || Date.now() - new Date(runs[0].createdAt).getTime() < 60_000);
  const waiting = runs.some((r) => r.status === "sleeping");
  const held = runs.some((r) => r.steps.some((s) => s.status === "held"));
  const state = running ? "Running" : failed ? "Failed" : waiting ? "Waiting" : held ? "Held" : nothingSent ? "Skipped" : "Done";
  const isDigest = runs[0].triggerKey.startsWith("digest:");

  return (
    <li
      className={cn(
        "rounded-xl border bg-card animate-in fade-in slide-in-from-top-2 motion-reduce:animate-none",
        running && "border-input",
        failed && !running && "border-destructive/60",
      )}
    >
      <button
        aria-expanded={expanded}
        onClick={() => setOpen(!expanded)}
        className="flex w-full items-center gap-3 p-3 text-left"
      >
        <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-input bg-accent text-muted-foreground">
          <FileText className="size-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium">{isDigest ? "Daily digest" : runs[0].fileName}</span>
          <span className="block text-xs text-muted-foreground" suppressHydrationWarning>
            {ago(runs[0].createdAt)}
          </span>
        </span>
        <span
          className={cn(
            "rounded-full border border-input px-2 py-0.5 text-xs text-muted-foreground",
            state === "Running" && "border-muted-foreground text-foreground",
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
                <Job name={isDigest ? "Files collected" : "File captured"} status="succeeded" />
                {run.steps.map((s) => (
                  <Job
                    key={s.nodeId}
                    name={jobName[s.type] ?? `Send to ${s.type}`}
                    status={s.status}
                    detail={jobDetail(s.status, s.detail)}
                    ms={s.durationMs}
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
          {runs[0].triggerKey.startsWith("hook:") ? "Open link" : "Open in Drive"}
        </a>
      )}
    </li>
  );
}

const STATUS: Record<string, (runs: ActivityRun[]) => boolean> = {
  All: () => true,
  Running: (runs) => runs.some((r) => isActive(r.status) || r.status === "sleeping"),
  Failed: (runs) => runs.some((r) => r.status === "failed"),
  Done: (runs) => runs.every((r) => r.status === "succeeded"),
};

export default function ActivityFeed({ data, error }: { data: Activity | null; error: boolean }) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All");
  const [workflow, setWorkflow] = useState("");

  const names = new Map((data?.runs ?? []).map((r) => [r.workflowId, r.workflow.name]));
  const files = new Map<string, ActivityRun[]>();
  for (const run of data?.runs ?? []) {
    if (!run.fileName.toLowerCase().includes(query.toLowerCase())) continue;
    if (workflow && run.workflowId !== workflow) continue;
    files.set(run.triggerKey, [...(files.get(run.triggerKey) ?? []), run]);
  }
  for (const [key, runs] of files) if (!STATUS[status](runs)) files.delete(key);
  const filtered = !!query || !!workflow || status !== "All";

  return (
    <div className="flex flex-col gap-2.5">
      <SearchField value={query} onChange={setQuery} label="Search files" />
      <div className="flex flex-wrap gap-2">
        <Filters label="Status" options={Object.keys(STATUS)} value={status} onChange={setStatus} />
        {names.size > 1 && (
          <select
            aria-label="Workflow"
            value={workflow}
            onChange={(e) => setWorkflow(e.target.value)}
            className="min-w-0 max-w-full rounded-lg border bg-background px-2 py-2 text-sm"
          >
            <option value="">All workflows</option>
            {[...names].map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        )}
      </div>
      {error && <p role="alert" className="text-sm text-destructive">Could not refresh activity. Trying again.</p>}
      {!data && !error && <p className="text-sm text-muted-foreground">Loading activity</p>}
      {data && !files.size && (
        <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
          {filtered
            ? "No file in the latest runs matches."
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
      {data && data.runs.length >= RUN_LIMIT && (
        <p className="text-xs text-muted-foreground">Showing the latest {RUN_LIMIT} runs.</p>
      )}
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
