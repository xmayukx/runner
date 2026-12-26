import { Empty, Page } from "@/components/global/page";
import RouteChips from "@/components/global/route-chips";
import { ago } from "@/lib/ago";
import { overview } from "@/lib/overview";
import { requireUserId } from "@/lib/session";
import { cn } from "@/lib/utils";
import { Check, FileText } from "lucide-react";
import Link from "next/link";
import React from "react";
import LazyCharts from "./_components/lazy-charts";

export const dynamic = "force-dynamic";

const STATE: Record<string, string> = { succeeded: "Done", failed: "Failed", sleeping: "Waiting", queued: "Waiting", running: "Running", retrying: "Retrying" };

export default async function DashboardPage() {
  const data = await overview(await requireUserId());
  const stats = [
    { value: data.stats.files, label: "Files captured" },
    { value: data.stats.sent, label: "Messages sent" },
    { value: data.stats.rate === null ? "None yet" : `${data.stats.rate}%`, label: "Delivery rate" },
    { value: data.stats.on, label: "Workflows on" },
  ];

  return (
    <Page title="Dashboard" description="Last 7 days, by UTC date">
      {data.problems.map((p) => (
        <div key={p.href + p.title} className="flex flex-wrap items-center gap-3 rounded-xl border border-destructive/60 bg-card p-4">
          <p className="min-w-0 flex-1 basis-60 break-words text-sm">
            <span className="font-medium">{p.title}.</span> <span className="text-muted-foreground">{p.text}</span>
          </p>
          <Link href={p.href} className="rounded-lg border border-input px-3 py-2 text-sm hover:bg-accent">
            {p.action}
          </Link>
        </div>
      ))}

      {data.setup && (
        <section className="rounded-xl border bg-card p-4">
          <h2 className="pb-2 font-semibold">Get set up</h2>
          <ol>
            {data.setup.map((step) => (
              <li key={step.label}>
                <Link href={step.href} className="flex items-center gap-3 py-2 text-sm hover:underline">
                  <span className={cn("grid size-5 place-items-center rounded-full border border-input", step.done && "border-success bg-success text-background")}>
                    {step.done && <Check className="size-3" strokeWidth={3} />}
                  </span>
                  <span className={cn(step.done && "text-muted-foreground line-through")}>{step.label}</span>
                  <span className="sr-only">{step.done ? "Done" : "Not done"}</span>
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}

      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <li key={s.label} className="rounded-xl border bg-card p-4">
            <p className="text-2xl font-semibold tabular-nums">{s.value}</p>
            <p className="text-sm text-muted-foreground">{s.label}</p>
          </li>
        ))}
      </ul>

      <div className="grid gap-3 lg:grid-cols-2">
        <section className="min-w-0 rounded-xl border bg-card p-4">
          <h2 className="pb-2 font-semibold">Live now</h2>
          {!data.live.length && <p className="text-sm text-muted-foreground">No workflow is on.</p>}
          <ul className="divide-y">
            {data.live.map((flow) => (
              <li key={flow.id} className="py-3">
                <Link href={`/workflows/editor/${flow.id}`} className="font-medium hover:underline">
                  {flow.name}
                </Link>
                <div className="py-2">
                  <RouteChips types={flow.types} />
                </div>
                <p className="text-xs text-muted-foreground">
                  {flow.runs} {flow.runs === 1 ? "run" : "runs"} this week{flow.last && `, last ${ago(flow.last)}`}
                </p>
              </li>
            ))}
          </ul>
        </section>
        <section className="min-w-0 rounded-xl border bg-card p-4">
          <div className="flex items-center justify-between pb-2">
            <h2 className="font-semibold">Recent files</h2>
            <Link href="/logs" className="text-sm text-muted-foreground hover:text-foreground">
              All runs
            </Link>
          </div>
          {!data.recent.length && <p className="text-sm text-muted-foreground">Nothing has arrived yet.</p>}
          <ul className="divide-y">
            {data.recent.map((run) => (
              <li key={run.id} className="flex items-center gap-3 py-3">
                <FileText className="size-4 shrink-0 text-muted-foreground" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{run.triggerKey.startsWith("digest:") ? "Daily digest" : run.fileName}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {run.workflow.name}, {ago(run.createdAt)}
                  </p>
                </div>
                <span className={cn("text-xs text-muted-foreground", run.status === "failed" && "text-destructive")}>
                  {STATE[run.status] ?? run.status}
                </span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {data.stats.files > 0 ? (
        <LazyCharts
          days={data.days.map((d) => d.toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" }))}
          completed={data.completed}
          failed={data.failedPerDay}
          outcomes={data.outcomes}
        />
      ) : (
        <Empty>
          No runs in the last 7 days. <Link href="/workflows" className="text-foreground underline">Turn a workflow on</Link> and add a
          file to your Drive.
        </Empty>
      )}
    </Page>
  );
}
