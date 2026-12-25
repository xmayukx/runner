"use client";
import { BarChart } from "@/components/charts/bar-chart";
import { DonutChart } from "@/components/charts/donut-chart";

type Props = {
  days: string[];
  completed: number[];
  failed: number[];
  outcomes: { sent: number; failed: number; skipped: number };
};

export default function Charts({ days, completed, failed, outcomes }: Props) {
  return (
    <div className="grid gap-3 lg:grid-cols-3">
      <section className="min-w-0 rounded-xl border bg-card p-4 lg:col-span-2">
        <h2 className="pb-3 text-sm font-semibold">Runs per day</h2>
        <BarChart
          label="Runs per day"
          layout="stacked"
          categories={days}
          series={[
            { id: "completed", name: "Completed or running", color: "hsl(var(--primary))", values: completed },
            { id: "failed", name: "Failed", color: "hsl(var(--destructive))", values: failed },
          ]}
        />
      </section>
      <section className="min-w-0 rounded-xl border bg-card p-4">
        <h2 className="pb-3 text-sm font-semibold">What happened to each step</h2>
        <DonutChart
          segments={[
            { id: "sent", name: "Sent", color: "var(--success)", value: outcomes.sent },
            { id: "skipped", name: "Skipped", color: "hsl(var(--muted-foreground))", value: outcomes.skipped },
            { id: "failed", name: "Failed", color: "hsl(var(--destructive))", value: outcomes.failed },
          ]}
        />
      </section>
    </div>
  );
}
