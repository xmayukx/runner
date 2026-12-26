import { db } from "@/lib/db";
import { requireUserId } from "@/lib/session";
import Link from "next/link";
import Charts from "./_components/charts";

export const dynamic = "force-dynamic";

const DAY = 24 * 60 * 60 * 1000;

export default async function DashboardPage() {
  const userId = await requireUserId();
  const today = new Date(new Date().toISOString().slice(0, 10)).getTime();
  const [runs, published] = await Promise.all([
    db.run.findMany({
      where: { userId, createdAt: { gte: new Date(today - 6 * DAY) }, NOT: { triggerKey: { startsWith: "test-" } } },
      select: { createdAt: true, status: true, triggerKey: true, steps: { where: { type: { notIn: ["Condition", "Wait", "Daily Digest"] } }, select: { status: true } } },
    }),
    db.workflows.count({ where: { userId, publish: true } }),
  ]);

  const days = Array.from({ length: 7 }, (_, i) => new Date(today - (6 - i) * DAY));
  const perDay = (status: "failed" | "other") =>
    days.map(
      (day) =>
        runs.filter(
          (r) =>
            r.createdAt.toISOString().slice(0, 10) === day.toISOString().slice(0, 10) &&
            (r.status === "failed") === (status === "failed"),
        ).length,
    );
  const steps = runs.flatMap((r) => r.steps);
  const count = (status: string) => steps.filter((s) => s.status === status).length;
  const sent = count("succeeded");
  const failed = count("failed");

  const stats = [
    { value: new Set(runs.map((r) => r.triggerKey)).size, label: "Files captured" },
    { value: sent, label: "Messages sent" },
    { value: sent + failed ? `${Math.round((sent / (sent + failed)) * 100)}%` : "None yet", label: "Delivery rate" },
    { value: published, label: "Workflows on" },
  ];

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-4 p-6">
      <div>
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <p className="text-sm text-muted-foreground">Last 7 days, by UTC date</p>
      </div>
      <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <li key={s.label} className="rounded-xl border bg-card p-4">
            <p className="text-2xl font-semibold tabular-nums">{s.value}</p>
            <p className="text-sm text-muted-foreground">{s.label}</p>
          </li>
        ))}
      </ul>
      {runs.length ? (
        <Charts
          days={days.map((d) => d.toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" }))}
          completed={perDay("other")}
          failed={perDay("failed")}
          outcomes={{ sent, failed, skipped: count("skipped") }}
        />
      ) : (
        <p className="rounded-xl border border-dashed p-6 text-sm text-muted-foreground">
          No runs in the last 7 days. <Link href="/workflows" className="text-foreground underline">Turn a workflow on</Link> and
          add a file to your Drive.
        </p>
      )}
    </div>
  );
}
